;; Test as-contract in Clarity 4
(define-public (test-transfer (amount uint) (recipient principal))
  (as-contract (stx-transfer? amount tx-sender recipient))
)
