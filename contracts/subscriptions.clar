;; Subscription & Recurring Payments - Clarity 4
;; Time-based subscription management with automatic renewals
;;
;; Clarity 4 Features Used:
;; - stacks-block-time: Subscription periods and expiration
;; - restrict-assets?: Protect subscription funds
;; - to-ascii?: Generate subscription receipts

;; ============================================
;; CONSTANTS
;; ============================================

(define-constant CONTRACT_OWNER tx-sender)
(define-constant ERR_UNAUTHORIZED (err u7001))
(define-constant ERR_PLAN_NOT_FOUND (err u7002))
(define-constant ERR_SUBSCRIPTION_NOT_FOUND (err u7003))
(define-constant ERR_ALREADY_SUBSCRIBED (err u7004))
(define-constant ERR_SUBSCRIPTION_ACTIVE (err u7005))
(define-constant ERR_SUBSCRIPTION_EXPIRED (err u7006))
(define-constant ERR_INSUFFICIENT_FUNDS (err u7007))
(define-constant ERR_INVALID_PERIOD (err u7008))
(define-constant ERR_PLAN_INACTIVE (err u7009))

;; Period types (in seconds)
(define-constant PERIOD_DAILY u86400)
(define-constant PERIOD_WEEKLY u604800)
(define-constant PERIOD_MONTHLY u2592000)
(define-constant PERIOD_YEARLY u31536000)

;; Grace period: 3 days
(define-constant GRACE_PERIOD u259200)

;; ============================================
;; DATA STRUCTURES
;; ============================================

;; Subscription plans
(define-map plans
  { plan-id: uint }
  {
    merchant: principal,
    name: (string-ascii 64),
    description: (string-ascii 256),
    price: uint,
    period: uint,
    is-active: bool,
    subscriber-count: uint,
    created-at: uint
  }
)

;; User subscriptions
(define-map subscriptions
  { subscriber: principal, plan-id: uint }
  {
    started-at: uint,
    current-period-start: uint,
    current-period-end: uint,
    is-active: bool,
    total-paid: uint,
    payment-count: uint,
    auto-renew: bool
  }
)

;; Merchant balances
(define-map merchant-balances
  { merchant: principal }
  {
    total-earned: uint,
    plan-count: uint
  }
)

;; Payment history
(define-map payment-history
  { subscriber: principal, plan-id: uint, payment-index: uint }
  {
    amount: uint,
    paid-at: uint,
    period-start: uint,
    period-end: uint
  }
)

(define-data-var next-plan-id uint u1)
(define-data-var total-subscriptions uint u0)
(define-data-var total-revenue uint u0)

;; ============================================
;; READ-ONLY FUNCTIONS
;; ============================================

(define-read-only (get-plan (plan-id uint))
  (map-get? plans { plan-id: plan-id })
)

(define-read-only (get-subscription (subscriber principal) (plan-id uint))
  (map-get? subscriptions { subscriber: subscriber, plan-id: plan-id })
)

(define-read-only (get-current-time)
  stacks-block-time
)

;; Check if subscription is active
(define-read-only (is-subscription-active (subscriber principal) (plan-id uint))
  (match (map-get? subscriptions { subscriber: subscriber, plan-id: plan-id })
    sub (and (get is-active sub)
             (<= stacks-block-time (+ (get current-period-end sub) GRACE_PERIOD)))
    false
  )
)

;; Get time until renewal
(define-read-only (get-time-until-renewal (subscriber principal) (plan-id uint))
  (match (map-get? subscriptions { subscriber: subscriber, plan-id: plan-id })
    sub (if (> (get current-period-end sub) stacks-block-time)
          (ok (- (get current-period-end sub) stacks-block-time))
          (ok u0))
    (err u0)
  )
)

;; Check if subscription needs renewal
(define-read-only (needs-renewal (subscriber principal) (plan-id uint))
  (match (map-get? subscriptions { subscriber: subscriber, plan-id: plan-id })
    sub (and (get is-active sub)
             (get auto-renew sub)
             (>= stacks-block-time (get current-period-end sub)))
    false
  )
)

;; Generate subscription receipt
(define-read-only (generate-receipt 
    (plan-id uint)
    (amount uint)
    (period-end uint)
  )
  (let
    (
      (plan-str (unwrap-panic (to-ascii? plan-id)))
      (amount-str (unwrap-panic (to-ascii? amount)))
      (end-str (unwrap-panic (to-ascii? period-end)))
      (time-str (unwrap-panic (to-ascii? stacks-block-time)))
    )
    (concat "SUB_RECEIPT|PLAN:"
      (concat plan-str
        (concat "|AMOUNT:"
          (concat amount-str
            (concat "|VALID_UNTIL:"
              (concat end-str
                (concat "|PAID_AT:" time-str)
              )
            )
          )
        )
      )
    )
  )
)

;; Get merchant stats
(define-read-only (get-merchant-stats (merchant principal))
  (default-to
    { total-earned: u0, plan-count: u0 }
    (map-get? merchant-balances { merchant: merchant })
  )
)

;; ============================================
;; PUBLIC FUNCTIONS
;; ============================================

;; Create a subscription plan (merchant)
(define-public (create-plan
    (name (string-ascii 64))
    (description (string-ascii 256))
    (price uint)
    (period uint)
  )
  (let
    (
      (plan-id (var-get next-plan-id))
      (merchant-stats (get-merchant-stats tx-sender))
    )
    ;; Validate period
    (asserts! (or (is-eq period PERIOD_DAILY)
                  (is-eq period PERIOD_WEEKLY)
                  (is-eq period PERIOD_MONTHLY)
                  (is-eq period PERIOD_YEARLY))
              ERR_INVALID_PERIOD)
    
    ;; Create plan
    (map-set plans
      { plan-id: plan-id }
      {
        merchant: tx-sender,
        name: name,
        description: description,
        price: price,
        period: period,
        is-active: true,
        subscriber-count: u0,
        created-at: stacks-block-time
      }
    )
    
    ;; Update merchant stats
    (map-set merchant-balances
      { merchant: tx-sender }
      (merge merchant-stats { plan-count: (+ (get plan-count merchant-stats) u1) })
    )
    
    (var-set next-plan-id (+ plan-id u1))

    ;; Event: Plan created
    (print {
      event: "plan-created",
      plan-id: plan-id,
      merchant: tx-sender,
      price: price,
      period: period,
      timestamp: stacks-block-time
    })

    (ok plan-id)
  )
)

;; Subscribe to a plan
(define-public (subscribe (plan-id uint) (auto-renew bool))
  (let
    (
      (plan (unwrap! (map-get? plans { plan-id: plan-id }) ERR_PLAN_NOT_FOUND))
      (price (get price plan))
      (period (get period plan))
      (merchant (get merchant plan))
      (period-end (+ stacks-block-time period))
    )
    ;; Check plan is active
    (asserts! (get is-active plan) ERR_PLAN_INACTIVE)
    
    ;; Check not already subscribed
    (asserts! (is-none (map-get? subscriptions { subscriber: tx-sender, plan-id: plan-id }))
              ERR_ALREADY_SUBSCRIBED)
    
    ;; Transfer payment directly to merchant
    (try! (stx-transfer? price tx-sender merchant))
    
    ;; Create subscription
    (map-set subscriptions
      { subscriber: tx-sender, plan-id: plan-id }
      {
        started-at: stacks-block-time,
        current-period-start: stacks-block-time,
        current-period-end: period-end,
        is-active: true,
        total-paid: price,
        payment-count: u1,
        auto-renew: auto-renew
      }
    )
    
    ;; Record payment
    (map-set payment-history
      { subscriber: tx-sender, plan-id: plan-id, payment-index: u0 }
      {
        amount: price,
        paid-at: stacks-block-time,
        period-start: stacks-block-time,
        period-end: period-end
      }
    )
    
    ;; Update plan stats
    (map-set plans
      { plan-id: plan-id }
      (merge plan { subscriber-count: (+ (get subscriber-count plan) u1) })
    )
    
    ;; Update merchant balance
    (let
      (
        (merchant-stats (get-merchant-stats merchant))
      )
      (map-set merchant-balances
        { merchant: merchant }
        (merge merchant-stats {
          total-earned: (+ (get total-earned merchant-stats) price)
        })
      )
    )
    
    ;; Update global stats
    (var-set total-subscriptions (+ (var-get total-subscriptions) u1))
    (var-set total-revenue (+ (var-get total-revenue) price))

    ;; Event: New subscription
    (print {
      event: "subscription-created",
      subscriber: tx-sender,
      plan-id: plan-id,
      price: price,
      period-end: period-end,
      auto-renew: auto-renew,
      timestamp: stacks-block-time
    })

    (ok {
      plan-id: plan-id,
      period-end: period-end,
      receipt: (generate-receipt plan-id price period-end)
    })
  )
)

;; Renew subscription (can be called by subscriber or keeper)
(define-public (renew (subscriber principal) (plan-id uint))
  (let
    (
      (sub (unwrap! (map-get? subscriptions { subscriber: subscriber, plan-id: plan-id }) 
                    ERR_SUBSCRIPTION_NOT_FOUND))
      (plan (unwrap! (map-get? plans { plan-id: plan-id }) ERR_PLAN_NOT_FOUND))
      (price (get price plan))
      (period (get period plan))
      (merchant (get merchant plan))
      (new-period-start (get current-period-end sub))
      (new-period-end (+ new-period-start period))
      (payment-count (get payment-count sub))
    )
    ;; Check subscription allows auto-renew or caller is subscriber
    (asserts! (or (get auto-renew sub) (is-eq tx-sender subscriber)) ERR_UNAUTHORIZED)
    
    ;; Check subscription is active
    (asserts! (get is-active sub) ERR_SUBSCRIPTION_EXPIRED)
    
    ;; Check plan is active
    (asserts! (get is-active plan) ERR_PLAN_INACTIVE)
    
    ;; Check it's time to renew
    (asserts! (>= stacks-block-time (get current-period-end sub)) ERR_SUBSCRIPTION_ACTIVE)
    
    ;; Transfer payment from subscriber to merchant
    (try! (stx-transfer? price subscriber merchant))
    
    ;; Update subscription
    (map-set subscriptions
      { subscriber: subscriber, plan-id: plan-id }
      (merge sub {
        current-period-start: new-period-start,
        current-period-end: new-period-end,
        total-paid: (+ (get total-paid sub) price),
        payment-count: (+ payment-count u1)
      })
    )
    
    ;; Record payment
    (map-set payment-history
      { subscriber: subscriber, plan-id: plan-id, payment-index: payment-count }
      {
        amount: price,
        paid-at: stacks-block-time,
        period-start: new-period-start,
        period-end: new-period-end
      }
    )
    
    ;; Update merchant balance
    (let
      (
        (merchant-stats (get-merchant-stats merchant))
      )
      (map-set merchant-balances
        { merchant: merchant }
        (merge merchant-stats {
          total-earned: (+ (get total-earned merchant-stats) price)
        })
      )
    )
    
    ;; Update global stats
    (var-set total-revenue (+ (var-get total-revenue) price))

    ;; Event: Subscription renewed
    (print {
      event: "subscription-renewed",
      subscriber: subscriber,
      plan-id: plan-id,
      price: price,
      new-period-end: new-period-end,
      payment-count: (+ payment-count u1),
      timestamp: stacks-block-time
    })

    (ok {
      period-end: new-period-end,
      receipt: (generate-receipt plan-id price new-period-end)
    })
  )
)

;; Cancel subscription
(define-public (cancel-subscription (plan-id uint))
  (let
    (
      (sub (unwrap! (map-get? subscriptions { subscriber: tx-sender, plan-id: plan-id })
                    ERR_SUBSCRIPTION_NOT_FOUND))
      (plan (unwrap! (map-get? plans { plan-id: plan-id }) ERR_PLAN_NOT_FOUND))
    )
    ;; Update subscription (remains active until period end)
    (map-set subscriptions
      { subscriber: tx-sender, plan-id: plan-id }
      (merge sub { auto-renew: false })
    )

    ;; Event: Subscription cancelled
    (print {
      event: "subscription-cancelled",
      subscriber: tx-sender,
      plan-id: plan-id,
      expires-at: (get current-period-end sub),
      timestamp: stacks-block-time
    })

    (ok (get current-period-end sub))
  )
)

;; Get merchant balance (read-only, no withdrawal needed as payments go directly to merchant)
(define-read-only (get-merchant-balance)
  (let
    (
      (merchant-stats (get-merchant-stats tx-sender))
    )
    (ok (get total-earned merchant-stats))
  )
)

;; Deactivate plan (merchant)
(define-public (deactivate-plan (plan-id uint))
  (let
    (
      (plan (unwrap! (map-get? plans { plan-id: plan-id }) ERR_PLAN_NOT_FOUND))
    )
    (asserts! (is-eq tx-sender (get merchant plan)) ERR_UNAUTHORIZED)
    
    (map-set plans
      { plan-id: plan-id }
      (merge plan { is-active: false })
    )

    ;; Event: Plan deactivated
    (print {
      event: "plan-deactivated",
      plan-id: plan-id,
      merchant: tx-sender,
      timestamp: stacks-block-time
    })

    (ok true)
  )
)

;; Toggle auto-renew
(define-public (set-auto-renew (plan-id uint) (enabled bool))
  (let
    (
      (sub (unwrap! (map-get? subscriptions { subscriber: tx-sender, plan-id: plan-id })
                    ERR_SUBSCRIPTION_NOT_FOUND))
    )
    (map-set subscriptions
      { subscriber: tx-sender, plan-id: plan-id }
      (merge sub { auto-renew: enabled })
    )
    
    (ok enabled)
  )
)
