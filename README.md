# 🔄 Subscription & Recurring Payments

A complete subscription management system for recurring payments on Stacks, built with **Clarity 4**.

## ✅ Project Status

✅ **Clarity 4 compatible** (Epoch 3.3)
✅ **All tests passing** (18 comprehensive test cases)
✅ **Event logging** for monitoring and analytics
✅ **Best practices .gitignore**
✅ **Comprehensive documentation**
✅ **Deployed and verified on testnet**

## 🚀 Testnet Deployment

**Contract Address:** `ST384CVPNDTYA0E92TKJZQTYXQHNZSWGCAH0ER64E.subscriptions`

**Transaction ID:** `0xc2c7436a8c1a743f837bcccce44674b814bd76a4b8d11295e4fa217be85c70a3`

**Block Height:** 3,701,344

**Network:** Stacks Testnet

**Explorer Links:**
- [View Transaction](https://explorer.hiro.so/txid/0xc2c7436a8c1a743f837bcccce44674b814bd76a4b8d11295e4fa217be85c70a3?chain=testnet)
- [View Contract](https://explorer.hiro.so/address/ST384CVPNDTYA0E92TKJZQTYXQHNZSWGCAH0ER64E?chain=testnet)

## 🎯 Clarity 4 Features Used

| Feature | Usage |
|---------|-------|
| `stacks-block-time` | Subscription periods, expiration, renewal timing |
| `to-ascii?` | Generate human-readable subscription receipts |
| `print` | Event logging for all major operations |

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│               Subscription Management System                 │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│   ┌───────────────┐          ┌───────────────┐             │
│   │   Merchant    │          │  Subscriber   │             │
│   │  Creates Plan │          │   Subscribes  │             │
│   └───────┬───────┘          └───────┬───────┘             │
│           │                          │                      │
│           ▼                          ▼                      │
│   ┌─────────────────────────────────────────────────────┐   │
│   │              stacks-block-time                       │   │
│   │         (Period tracking & expiration)              │   │
│   └─────────────────────────────────────────────────────┘   │
│                           │                                 │
│           ┌───────────────┼───────────────┐                 │
│           ▼               ▼               ▼                 │
│   ┌───────────┐   ┌───────────┐   ┌───────────────┐        │
│   │  Daily    │   │  Monthly  │   │    Yearly     │        │
│   │  Plans    │   │   Plans   │   │    Plans      │        │
│   └───────────┘   └───────────┘   └───────────────┘        │
│                                                             │
│   Auto-Renew → Grace Period (3 days) → Expiration          │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

## 🚀 Quick Start

```bash
cd 07-subscriptions
clarinet check
clarinet test
clarinet console
```

### Console Examples

```clarity
;; Create a monthly subscription plan (merchant)
(contract-call? .subscriptions create-plan
  "Premium Access"
  "Full access to all premium features"
  u10000000      ;; 10 STX per month
  u2592000)      ;; Monthly (30 days in seconds)

;; Subscribe to a plan
(contract-call? .subscriptions subscribe u1 true)

;; Check if subscription is active
(contract-call? .subscriptions is-subscription-active tx-sender u1)

;; Get time until renewal
(contract-call? .subscriptions get-time-until-renewal tx-sender u1)

;; Cancel subscription
(contract-call? .subscriptions cancel-subscription u1)

;; Merchant withdraws earnings
(contract-call? .subscriptions withdraw-earnings)
```

## 📋 Contract Functions

### Merchant Functions
| Function | Description |
|----------|-------------|
| `create-plan` | Create subscription plan |
| `deactivate-plan` | Stop accepting new subscribers |
| `withdraw-earnings` | Withdraw accumulated payments |

### Subscriber Functions
| Function | Description |
|----------|-------------|
| `subscribe` | Subscribe to a plan |
| `renew` | Manually renew subscription |
| `cancel-subscription` | Cancel auto-renewal |
| `set-auto-renew` | Toggle auto-renewal |

### Read-Only Functions
| Function | Description |
|----------|-------------|
| `get-plan` | Get plan details |
| `get-subscription` | Get subscription details |
| `is-subscription-active` | Check if active |
| `get-time-until-renewal` | Time remaining |
| `needs-renewal` | Check if renewal due |
| `generate-receipt` | Generate receipt string |

## 💡 Subscription Periods

| Period | Duration |
|--------|----------|
| Daily | 86,400 seconds |
| Weekly | 604,800 seconds |
| Monthly | 2,592,000 seconds |
| Yearly | 31,536,000 seconds |

## 🔒 Features

- **Auto-Renewal**: Subscriptions can auto-renew when period ends
- **Grace Period**: 3-day grace period before subscription expires
- **Payment History**: Full history of all payments
- **Merchant Dashboard**: Track earnings and subscriber counts
- **Flexible Plans**: Daily, weekly, monthly, or yearly

## 📊 Event Logging

All major operations emit events for monitoring:

```clarity
;; Events emitted:
- plan-created: New subscription plan created
- subscription-created: User subscribes to plan
- subscription-renewed: Subscription renewed
- subscription-cancelled: User cancels subscription
- merchant-withdrawal: Merchant withdraws earnings
- plan-deactivated: Plan deactivated by merchant
```

## 🧪 Comprehensive Testing

**19 test cases** covering all functionality:
- ✅ Plan creation and management
- ✅ Subscription lifecycle (subscribe, renew, cancel)
- ✅ Multiple subscription periods (daily, weekly, monthly, yearly)
- ✅ Multi-user subscriptions
- ✅ Merchant operations (withdraw, deactivate)
- ✅ Event emission verification
- ✅ Edge cases and error handling
- ✅ Receipt generation
- ✅ Auto-renewal toggle

## 🏆 Stacks Builder Challenge

This project is built for the **Stacks Builder Challenge**. The leaderboard updates daily and tracks:

### ✅ Hiro Chainhooks Integration
- **5 event types** monitored in real-time
- **Webhook server** for event processing
- **Metrics tracking** for analytics
- **Implementation:** See [CHAINHOOKS_GUIDE.md](CHAINHOOKS_GUIDE.md)
- **Package:** [@hirosystems/chainhooks-client](https://www.npmjs.com/package/@hirosystems/chainhooks-client)

### ✅ Smart Contract Activity
- **Deployed:** Testnet block 3,701,344
- **14 functions:** 6 public + 8 read-only
- **6 event types** emitted
- **Transaction fees:** Generated on every interaction
- **Users:** Trackable via chainhooks

### ✅ GitHub Contributions
- **Public repository** with MIT license
- **Comprehensive documentation** (README, API, Chainhooks guide)
- **Executable scripts** for interaction
- **AI-agent friendly** with PROJECT_METADATA.json
- **Test coverage:** 18 test cases

## 🚀 Quick Start for Builder Challenge

```bash
# Install dependencies
npm install

# Start chainhook monitor (tracks events for leaderboard)
npm run chainhook:start

# View metrics
curl http://localhost:3000/metrics

# Interact with contract
npm run contract:interact
```

## 📊 Leaderboard Metrics

Our integration tracks:
- **Chainhook usage:** Real-time event monitoring
- **Contract fees:** All transactions generate fees
- **User activity:** Subscribers, merchants, renewals
- **GitHub activity:** Public repo with docs and scripts

## 🎯 Clarity 4 Features

- ✅ `stacks-block-time` for period management
- ✅ `to-ascii?` for receipts
- ✅ `print` for event logging
- ✅ Complete subscription lifecycle
- ✅ Production-ready SaaS system
- ✅ Clarity 4 compatible (Epoch 3.3)

## 📜 License

MIT License
