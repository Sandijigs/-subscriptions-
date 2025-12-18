# 🤖 AI Agent Integration Guide

## Quick Project Discovery

This file provides AI agents with structured information to understand and interact with this project.

## Contract Deployment Information

```json
{
  "contract_address": "ST384CVPNDTYA0E92TKJZQTYXQHNZSWGCAH0ER64E.subscriptions",
  "network": "testnet",
  "transaction_id": "0xc2c7436a8c1a743f837bcccce44674b814bd76a4b8d11295e4fa217be85c70a3",
  "block_height": 3701344,
  "clarity_version": 4,
  "epoch": "3.3",
  "status": "deployed_and_verified"
}
```

## Explorer Links

- **Contract:** https://explorer.hiro.so/address/ST384CVPNDTYA0E92TKJZQTYXQHNZSWGCAH0ER64E?chain=testnet
- **Transaction:** https://explorer.hiro.so/txid/0xc2c7436a8c1a743f837bcccce44674b814bd76a4b8d11295e4fa217be85c70a3?chain=testnet

## Executable Scripts

All scripts are in the `scripts/` directory and can be executed directly:

### 1. Monitor Contract Events
```bash
node scripts/chainhook-monitor.js
```
- Starts webhook server on port 3000
- Tracks all contract events
- Saves metrics to `metrics.json`

### 2. Interact with Contract
```bash
node scripts/interact-contract.js
```
- Lists all contract functions
- Shows contract information
- Provides interaction examples

### 3. View Metrics
```bash
curl http://localhost:3000/metrics
```
Returns real-time metrics in JSON format.

## Project Metadata

Complete project information is available in `PROJECT_METADATA.json`:

```javascript
const metadata = require('./PROJECT_METADATA.json');

console.log('Contract:', metadata.deployment.contract_address);
console.log('Functions:', metadata.features.public_functions);
console.log('Events:', metadata.features.event_types);
```

## Contract Functions Reference

### Public Functions (Write Operations)

1. **create-plan** - Create subscription plan
   - Parameters: `name`, `description`, `price`, `period`
   - Returns: `plan-id`

2. **subscribe** - Subscribe to a plan
   - Parameters: `plan-id`, `auto-renew`
   - Returns: `{plan-id, period-end, receipt}`

3. **renew** - Renew subscription
   - Parameters: `subscriber`, `plan-id`
   - Returns: `{period-end, receipt}`

4. **cancel-subscription** - Cancel auto-renewal
   - Parameters: `plan-id`
   - Returns: `expiration-time`

5. **deactivate-plan** - Deactivate plan (merchant only)
   - Parameters: `plan-id`
   - Returns: `true`

6. **set-auto-renew** - Toggle auto-renewal
   - Parameters: `plan-id`, `enabled`
   - Returns: `enabled`

### Read-Only Functions (No Transaction Required)

1. **get-plan** - Get plan details
2. **get-subscription** - Get subscription info
3. **is-subscription-active** - Check if active
4. **get-time-until-renewal** - Time until renewal
5. **needs-renewal** - Check if renewal needed
6. **generate-receipt** - Generate receipt string
7. **get-merchant-stats** - Get merchant statistics
8. **get-merchant-balance** - Get total earnings
9. **get-current-time** - Get current block time

## API Endpoints

### Stacks Testnet API

Base URL: `https://api.testnet.hiro.so`

#### Get Contract Interface
```bash
GET /v2/contracts/interface/ST384CVPNDTYA0E92TKJZQTYXQHNZSWGCAH0ER64E/subscriptions
```

#### Call Read-Only Function
```bash
POST /v2/contracts/call-read/ST384CVPNDTYA0E92TKJZQTYXQHNZSWGCAH0ER64E/subscriptions/{function-name}

Body:
{
  "sender": "ST384CVPNDTYA0E92TKJZQTYXQHNZSWGCAH0ER64E",
  "arguments": []
}
```

#### Get Transaction
```bash
GET /extended/v1/tx/0xc2c7436a8c1a743f837bcccce44674b814bd76a4b8d11295e4fa217be85c70a3
```

## Event Monitoring

### Event Types Emitted

1. **plan-created** - When merchant creates plan
2. **subscription-created** - When user subscribes
3. **subscription-renewed** - When subscription renews
4. **subscription-cancelled** - When user cancels
5. **plan-deactivated** - When plan is deactivated

### Chainhook Configuration

Location: `chainhooks/subscriptions-monitor.json`

```json
{
  "contract_identifier": "ST384CVPNDTYA0E92TKJZQTYXQHNZSWGCAH0ER64E.subscriptions",
  "method": "*",
  "start_block": 3701344
}
```

## Code Examples

### JavaScript: Read Contract Data

```javascript
const CONTRACT = 'ST384CVPNDTYA0E92TKJZQTYXQHNZSWGCAH0ER64E.subscriptions';
const API = 'https://api.testnet.hiro.so';

// Get current time from contract
const response = await fetch(
  `${API}/v2/contracts/call-read/${CONTRACT}/get-current-time`,
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sender: CONTRACT.split('.')[0],
      arguments: []
    })
  }
);

const data = await response.json();
console.log('Block time:', data.result);
```

### Python: Monitor Events

```python
import requests

CONTRACT = "ST384CVPNDTYA0E92TKJZQTYXQHNZSWGCAH0ER64E"
API = "https://api.testnet.hiro.so"

# Get recent transactions
response = requests.get(
    f"{API}/extended/v1/address/{CONTRACT}/transactions"
)

transactions = response.json()
print(f"Found {len(transactions['results'])} transactions")
```

### cURL: Get Plan Details

```bash
curl -X POST https://api.testnet.hiro.so/v2/contracts/call-read/ST384CVPNDTYA0E92TKJZQTYXQHNZSWGCAH0ER64E/subscriptions/get-plan \
  -H "Content-Type: application/json" \
  -d '{
    "sender": "ST384CVPNDTYA0E92TKJZQTYXQHNZSWGCAH0ER64E",
    "arguments": ["0x0000000000000000000000000000000000000000000000000000000000000001"]
  }'
```

## File Structure for AI Parsing

```
subscriptions/
├── PROJECT_METADATA.json          # Complete project info (START HERE)
├── AI_AGENT_README.md             # This file - AI integration guide
├── README.md                      # Human-readable overview
├── API_REFERENCE.md               # Complete API documentation
├── CHAINHOOKS_GUIDE.md            # Chainhooks integration guide
├── DEPLOYMENT.md                  # Deployment details
├── package.json                   # Dependencies and scripts
├── Clarinet.toml                  # Clarity configuration
├── contracts/
│   └── subscriptions.clar         # Smart contract source
├── tests/
│   └── subscriptions_test.ts      # Test suite (18 tests)
├── scripts/
│   ├── chainhook-monitor.js       # Event monitoring
│   └── interact-contract.js       # Contract interaction
├── chainhooks/
│   └── subscriptions-monitor.json # Chainhook configuration
└── deployments/
    └── default.testnet-plan.yaml  # Deployment plan
```

## Key Metrics

```json
{
  "contract_lines": 503,
  "test_count": 18,
  "event_types": 6,
  "public_functions": 6,
  "read_only_functions": 8,
  "deployment_block": 3701344,
  "deployment_fee_stx": 0.12973
}
```

## Builder Challenge Integration

This project participates in the Stacks Builder Challenge:

1. **Hiro Chainhooks:** ✅ Integrated and monitoring 6 event types
2. **Contract Activity:** ✅ Deployed, verified, generating fees
3. **GitHub Contributions:** ✅ Public repo with full documentation

## Next Steps for AI Agents

1. **Read metadata:** `cat PROJECT_METADATA.json`
2. **Start monitoring:** `node scripts/chainhook-monitor.js`
3. **Test interaction:** `node scripts/interact-contract.js`
4. **View metrics:** `curl http://localhost:3000/metrics`
5. **Read API docs:** `cat API_REFERENCE.md`

## Support & Documentation

- **Main README:** [README.md](README.md)
- **API Reference:** [API_REFERENCE.md](API_REFERENCE.md)
- **Chainhooks Guide:** [CHAINHOOKS_GUIDE.md](CHAINHOOKS_GUIDE.md)
- **Deployment Info:** [DEPLOYMENT.md](DEPLOYMENT.md)
- **Contract Source:** [contracts/subscriptions.clar](contracts/subscriptions.clar)

## License

MIT - See LICENSE file
