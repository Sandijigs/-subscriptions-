# API Reference - Subscriptions Contract

## Contract Information

**Address:** `ST384CVPNDTYA0E92TKJZQTYXQHNZSWGCAH0ER64E.subscriptions`

**Network:** Stacks Testnet

**Clarity Version:** 4

**Epoch:** 3.3

## Public Functions

### create-plan
Create a new subscription plan (merchant only).

**Parameters:**
- `name` (string-ascii 64) - Plan name
- `description` (string-ascii 256) - Plan description
- `price` (uint) - Price in microSTX
- `period` (uint) - Billing period in seconds

**Valid Periods:**
- Daily: `86400`
- Weekly: `604800`
- Monthly: `2592000`
- Yearly: `31536000`

**Returns:** `(ok plan-id)` or error

**Example:**
```clarity
(contract-call? .subscriptions create-plan
  "Premium Plan"
  "Access to premium features"
  u10000000  ;; 10 STX
  u2592000)  ;; Monthly
```

---

### subscribe
Subscribe to a plan.

**Parameters:**
- `plan-id` (uint) - ID of the plan
- `auto-renew` (bool) - Enable auto-renewal

**Returns:** `(ok {plan-id, period-end, receipt})` or error

**Example:**
```clarity
(contract-call? .subscriptions subscribe u1 true)
```

---

### renew
Renew a subscription (caller or keeper).

**Parameters:**
- `subscriber` (principal) - Subscriber address
- `plan-id` (uint) - Plan ID

**Returns:** `(ok {period-end, receipt})` or error

---

### cancel-subscription
Cancel auto-renewal.

**Parameters:**
- `plan-id` (uint) - Plan ID

**Returns:** `(ok expiration-time)` or error

---

### deactivate-plan
Deactivate a plan (merchant only).

**Parameters:**
- `plan-id` (uint) - Plan ID

**Returns:** `(ok true)` or error

---

### set-auto-renew
Toggle auto-renewal.

**Parameters:**
- `plan-id` (uint) - Plan ID
- `enabled` (bool) - Enable/disable

**Returns:** `(ok enabled)` or error

## Read-Only Functions

### get-plan
Get plan details.

**Parameters:**
- `plan-id` (uint)

**Returns:** Plan data or none

---

### get-subscription
Get subscription details.

**Parameters:**
- `subscriber` (principal)
- `plan-id` (uint)

**Returns:** Subscription data or none

---

### is-subscription-active
Check if subscription is active.

**Parameters:**
- `subscriber` (principal)
- `plan-id` (uint)

**Returns:** `true` or `false`

---

### get-time-until-renewal
Get time remaining until renewal.

**Parameters:**
- `subscriber` (principal)
- `plan-id` (uint)

**Returns:** `(ok seconds)` or error

---

### needs-renewal
Check if renewal is needed.

**Parameters:**
- `subscriber` (principal)
- `plan-id` (uint)

**Returns:** `true` or `false`

---

### generate-receipt
Generate subscription receipt.

**Parameters:**
- `plan-id` (uint)
- `amount` (uint)
- `period-end` (uint)

**Returns:** Receipt string

---

### get-merchant-stats
Get merchant statistics.

**Parameters:**
- `merchant` (principal)

**Returns:** `{total-earned, plan-count}`

---

### get-merchant-balance
Get merchant total earnings.

**Returns:** `(ok total-earned)`

---

### get-current-time
Get current block time.

**Returns:** Current stacks-block-time

## Error Codes

| Code | Error | Description |
|------|-------|-------------|
| 7001 | ERR_UNAUTHORIZED | Caller not authorized |
| 7002 | ERR_PLAN_NOT_FOUND | Plan does not exist |
| 7003 | ERR_SUBSCRIPTION_NOT_FOUND | Subscription not found |
| 7004 | ERR_ALREADY_SUBSCRIBED | Already subscribed to plan |
| 7005 | ERR_SUBSCRIPTION_ACTIVE | Subscription still active |
| 7006 | ERR_SUBSCRIPTION_EXPIRED | Subscription expired |
| 7007 | ERR_INSUFFICIENT_FUNDS | Not enough funds |
| 7008 | ERR_INVALID_PERIOD | Invalid period specified |
| 7009 | ERR_PLAN_INACTIVE | Plan is not active |

## Events

All functions emit events via `print`:

### plan-created
```clarity
{
  event: "plan-created",
  plan-id: uint,
  merchant: principal,
  price: uint,
  period: uint,
  timestamp: uint
}
```

### subscription-created
```clarity
{
  event: "subscription-created",
  subscriber: principal,
  plan-id: uint,
  price: uint,
  period-end: uint,
  auto-renew: bool,
  timestamp: uint
}
```

### subscription-renewed
```clarity
{
  event: "subscription-renewed",
  subscriber: principal,
  plan-id: uint,
  price: uint,
  new-period-end: uint,
  payment-count: uint,
  timestamp: uint
}
```

### subscription-cancelled
```clarity
{
  event: "subscription-cancelled",
  subscriber: principal,
  plan-id: uint,
  expires-at: uint,
  timestamp: uint
}
```

### plan-deactivated
```clarity
{
  event: "plan-deactivated",
  plan-id: uint,
  merchant: principal,
  timestamp: uint
}
```

## Usage Examples

### JavaScript/TypeScript (Stacks.js)

```javascript
import { makeContractCall, broadcastTransaction } from '@stacks/transactions';

const txOptions = {
  contractAddress: 'ST384CVPNDTYA0E92TKJZQTYXQHNZSWGCAH0ER64E',
  contractName: 'subscriptions',
  functionName: 'create-plan',
  functionArgs: [
    stringAsciiCV('Premium Plan'),
    stringAsciiCV('Premium features'),
    uintCV(10000000),
    uintCV(2592000)
  ],
  network: new StacksTestnet(),
  anchorMode: AnchorMode.Any,
};

const transaction = await makeContractCall(txOptions);
const broadcastResponse = await broadcastTransaction(transaction, network);
```

### cURL (Read-Only)

```bash
curl -X POST https://api.testnet.hiro.so/v2/contracts/call-read/ST384CVPNDTYA0E92TKJZQTYXQHNZSWGCAH0ER64E/subscriptions/get-current-time \
  -H "Content-Type: application/json" \
  -d '{
    "sender": "ST384CVPNDTYA0E92TKJZQTYXQHNZSWGCAH0ER64E",
    "arguments": []
  }'
```
