import { Clarinet, Tx, Chain, Account, types } from 'https://deno.land/x/clarinet@v1.7.1/index.ts';
import { assertEquals, assertExists, assert } from 'https://deno.land/std@0.170.0/testing/asserts.ts';

const PERIOD_DAILY = 86400;
const PERIOD_WEEKLY = 604800;
const PERIOD_MONTHLY = 2592000;
const PERIOD_YEARLY = 31536000;

Clarinet.test({
  name: "Merchant can create subscription plan",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const deployer = accounts.get('deployer')!;
    
    let block = chain.mineBlock([
      Tx.contractCall('subscriptions', 'create-plan', [
        types.ascii("Premium Plan"),
        types.ascii("Access to all premium features"),
        types.uint(10000000), // 10 STX
        types.uint(PERIOD_MONTHLY)
      ], deployer.address)
    ]);
    
    block.receipts[0].result.expectOk().expectUint(1);
  }
});

Clarinet.test({
  name: "User can subscribe to plan",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const deployer = accounts.get('deployer')!;
    const wallet1 = accounts.get('wallet_1')!;
    
    // Create plan
    let block = chain.mineBlock([
      Tx.contractCall('subscriptions', 'create-plan', [
        types.ascii("Premium Plan"),
        types.ascii("Access to all premium features"),
        types.uint(10000000),
        types.uint(PERIOD_MONTHLY)
      ], deployer.address)
    ]);
    
    // Subscribe
    block = chain.mineBlock([
      Tx.contractCall('subscriptions', 'subscribe', [
        types.uint(1),
        types.bool(true) // auto-renew
      ], wallet1.address)
    ]);
    
    block.receipts[0].result.expectOk();
  }
});

Clarinet.test({
  name: "Can check subscription status",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const deployer = accounts.get('deployer')!;
    const wallet1 = accounts.get('wallet_1')!;
    
    // Create plan and subscribe
    let block = chain.mineBlock([
      Tx.contractCall('subscriptions', 'create-plan', [
        types.ascii("Premium Plan"),
        types.ascii("Access to all premium features"),
        types.uint(10000000),
        types.uint(PERIOD_MONTHLY)
      ], deployer.address),
      Tx.contractCall('subscriptions', 'subscribe', [
        types.uint(1),
        types.bool(true)
      ], wallet1.address)
    ]);
    
    // Check if active
    let result = chain.callReadOnlyFn(
      'subscriptions',
      'is-subscription-active',
      [types.principal(wallet1.address), types.uint(1)],
      wallet1.address
    );
    
    result.result.expectBool(true);
  }
});

Clarinet.test({
  name: "Cannot subscribe twice to same plan",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const deployer = accounts.get('deployer')!;
    const wallet1 = accounts.get('wallet_1')!;
    
    // Create plan
    let block = chain.mineBlock([
      Tx.contractCall('subscriptions', 'create-plan', [
        types.ascii("Premium Plan"),
        types.ascii("Features"),
        types.uint(10000000),
        types.uint(PERIOD_MONTHLY)
      ], deployer.address)
    ]);
    
    // Subscribe twice
    block = chain.mineBlock([
      Tx.contractCall('subscriptions', 'subscribe', [
        types.uint(1),
        types.bool(true)
      ], wallet1.address),
      Tx.contractCall('subscriptions', 'subscribe', [
        types.uint(1),
        types.bool(true)
      ], wallet1.address)
    ]);
    
    block.receipts[0].result.expectOk();
    block.receipts[1].result.expectErr().expectUint(7004);
  }
});

Clarinet.test({
  name: "Can cancel subscription",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const deployer = accounts.get('deployer')!;
    const wallet1 = accounts.get('wallet_1')!;
    
    // Create plan and subscribe
    let block = chain.mineBlock([
      Tx.contractCall('subscriptions', 'create-plan', [
        types.ascii("Premium Plan"),
        types.ascii("Features"),
        types.uint(10000000),
        types.uint(PERIOD_MONTHLY)
      ], deployer.address),
      Tx.contractCall('subscriptions', 'subscribe', [
        types.uint(1),
        types.bool(true)
      ], wallet1.address)
    ]);
    
    // Cancel
    block = chain.mineBlock([
      Tx.contractCall('subscriptions', 'cancel-subscription', [
        types.uint(1)
      ], wallet1.address)
    ]);
    
    block.receipts[0].result.expectOk();
  }
});

Clarinet.test({
  name: "Can generate subscription receipt",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const deployer = accounts.get('deployer')!;
    
    let result = chain.callReadOnlyFn(
      'subscriptions',
      'generate-receipt',
      [types.uint(1), types.uint(10000000), types.uint(1234567890)],
      deployer.address
    );
    
    assertExists(result.result);
  }
});

Clarinet.test({
  name: "Invalid period fails plan creation",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const deployer = accounts.get('deployer')!;
    
    let block = chain.mineBlock([
      Tx.contractCall('subscriptions', 'create-plan', [
        types.ascii("Invalid Plan"),
        types.ascii("Bad period"),
        types.uint(10000000),
        types.uint(12345) // Invalid period
      ], deployer.address)
    ]);
    
    block.receipts[0].result.expectErr().expectUint(7008);
  }
});

Clarinet.test({
  name: "Can toggle auto-renew",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const deployer = accounts.get('deployer')!;
    const wallet1 = accounts.get('wallet_1')!;
    
    // Create and subscribe
    let block = chain.mineBlock([
      Tx.contractCall('subscriptions', 'create-plan', [
        types.ascii("Premium Plan"),
        types.ascii("Features"),
        types.uint(10000000),
        types.uint(PERIOD_MONTHLY)
      ], deployer.address),
      Tx.contractCall('subscriptions', 'subscribe', [
        types.uint(1),
        types.bool(true)
      ], wallet1.address)
    ]);
    
    // Toggle auto-renew off
    block = chain.mineBlock([
      Tx.contractCall('subscriptions', 'set-auto-renew', [
        types.uint(1),
        types.bool(false)
      ], wallet1.address)
    ]);
    
    block.receipts[0].result.expectOk().expectBool(false);
  }
});

Clarinet.test({
  name: "Event logging - plan creation emits correct event",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const deployer = accounts.get('deployer')!;

    let block = chain.mineBlock([
      Tx.contractCall('subscriptions', 'create-plan', [
        types.ascii("Event Test Plan"),
        types.ascii("Testing event emission"),
        types.uint(5000000),
        types.uint(PERIOD_MONTHLY)
      ], deployer.address)
    ]);

    block.receipts[0].result.expectOk().expectUint(1);

    // Check that event was printed
    const events = block.receipts[0].events;
    assert(events.length > 0, "Should emit events");
  }
});

Clarinet.test({
  name: "Merchant can withdraw earnings",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const deployer = accounts.get('deployer')!;
    const wallet1 = accounts.get('wallet_1')!;

    // Create plan and get subscription
    let block = chain.mineBlock([
      Tx.contractCall('subscriptions', 'create-plan', [
        types.ascii("Premium Plan"),
        types.ascii("Features"),
        types.uint(10000000),
        types.uint(PERIOD_MONTHLY)
      ], deployer.address),
      Tx.contractCall('subscriptions', 'subscribe', [
        types.uint(1),
        types.bool(true)
      ], wallet1.address)
    ]);

    // Merchant withdraws earnings
    block = chain.mineBlock([
      Tx.contractCall('subscriptions', 'withdraw-earnings', [], deployer.address)
    ]);

    block.receipts[0].result.expectOk().expectUint(10000000);
  }
});

Clarinet.test({
  name: "Merchant can deactivate plan",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const deployer = accounts.get('deployer')!;

    // Create plan
    let block = chain.mineBlock([
      Tx.contractCall('subscriptions', 'create-plan', [
        types.ascii("Temporary Plan"),
        types.ascii("Will be deactivated"),
        types.uint(5000000),
        types.uint(PERIOD_MONTHLY)
      ], deployer.address)
    ]);

    // Deactivate plan
    block = chain.mineBlock([
      Tx.contractCall('subscriptions', 'deactivate-plan', [
        types.uint(1)
      ], deployer.address)
    ]);

    block.receipts[0].result.expectOk().expectBool(true);
  }
});

Clarinet.test({
  name: "Cannot subscribe to inactive plan",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const deployer = accounts.get('deployer')!;
    const wallet1 = accounts.get('wallet_1')!;

    // Create and deactivate plan
    let block = chain.mineBlock([
      Tx.contractCall('subscriptions', 'create-plan', [
        types.ascii("Inactive Plan"),
        types.ascii("Will be deactivated"),
        types.uint(5000000),
        types.uint(PERIOD_MONTHLY)
      ], deployer.address),
      Tx.contractCall('subscriptions', 'deactivate-plan', [
        types.uint(1)
      ], deployer.address)
    ]);

    // Try to subscribe to inactive plan
    block = chain.mineBlock([
      Tx.contractCall('subscriptions', 'subscribe', [
        types.uint(1),
        types.bool(true)
      ], wallet1.address)
    ]);

    block.receipts[0].result.expectErr().expectUint(7009); // ERR_PLAN_INACTIVE
  }
});

Clarinet.test({
  name: "Can check time until renewal",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const deployer = accounts.get('deployer')!;
    const wallet1 = accounts.get('wallet_1')!;

    // Create plan and subscribe
    let block = chain.mineBlock([
      Tx.contractCall('subscriptions', 'create-plan', [
        types.ascii("Time Test Plan"),
        types.ascii("Testing time functions"),
        types.uint(10000000),
        types.uint(PERIOD_MONTHLY)
      ], deployer.address),
      Tx.contractCall('subscriptions', 'subscribe', [
        types.uint(1),
        types.bool(true)
      ], wallet1.address)
    ]);

    // Check time until renewal
    let result = chain.callReadOnlyFn(
      'subscriptions',
      'get-time-until-renewal',
      [types.principal(wallet1.address), types.uint(1)],
      wallet1.address
    );

    result.result.expectOk();
  }
});

Clarinet.test({
  name: "Can retrieve merchant stats",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const deployer = accounts.get('deployer')!;
    const wallet1 = accounts.get('wallet_1')!;

    // Create plan and subscribe
    let block = chain.mineBlock([
      Tx.contractCall('subscriptions', 'create-plan', [
        types.ascii("Stats Plan"),
        types.ascii("Testing merchant stats"),
        types.uint(15000000),
        types.uint(PERIOD_MONTHLY)
      ], deployer.address),
      Tx.contractCall('subscriptions', 'subscribe', [
        types.uint(1),
        types.bool(true)
      ], wallet1.address)
    ]);

    // Get merchant stats
    let result = chain.callReadOnlyFn(
      'subscriptions',
      'get-merchant-stats',
      [types.principal(deployer.address)],
      deployer.address
    );

    assertExists(result.result);
  }
});

Clarinet.test({
  name: "Multiple users can subscribe to same plan",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const deployer = accounts.get('deployer')!;
    const wallet1 = accounts.get('wallet_1')!;
    const wallet2 = accounts.get('wallet_2')!;
    const wallet3 = accounts.get('wallet_3')!;

    // Create plan
    let block = chain.mineBlock([
      Tx.contractCall('subscriptions', 'create-plan', [
        types.ascii("Multi-User Plan"),
        types.ascii("Multiple subscribers allowed"),
        types.uint(5000000),
        types.uint(PERIOD_MONTHLY)
      ], deployer.address)
    ]);

    // Multiple users subscribe
    block = chain.mineBlock([
      Tx.contractCall('subscriptions', 'subscribe', [
        types.uint(1),
        types.bool(true)
      ], wallet1.address),
      Tx.contractCall('subscriptions', 'subscribe', [
        types.uint(1),
        types.bool(true)
      ], wallet2.address),
      Tx.contractCall('subscriptions', 'subscribe', [
        types.uint(1),
        types.bool(false)
      ], wallet3.address)
    ]);

    block.receipts[0].result.expectOk();
    block.receipts[1].result.expectOk();
    block.receipts[2].result.expectOk();
  }
});

Clarinet.test({
  name: "Different subscription periods work correctly",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const deployer = accounts.get('deployer')!;

    // Create plans with different periods
    let block = chain.mineBlock([
      Tx.contractCall('subscriptions', 'create-plan', [
        types.ascii("Daily Plan"),
        types.ascii("Daily subscription"),
        types.uint(1000000),
        types.uint(PERIOD_DAILY)
      ], deployer.address),
      Tx.contractCall('subscriptions', 'create-plan', [
        types.ascii("Weekly Plan"),
        types.ascii("Weekly subscription"),
        types.uint(5000000),
        types.uint(PERIOD_WEEKLY)
      ], deployer.address),
      Tx.contractCall('subscriptions', 'create-plan', [
        types.ascii("Yearly Plan"),
        types.ascii("Yearly subscription"),
        types.uint(100000000),
        types.uint(PERIOD_YEARLY)
      ], deployer.address)
    ]);

    block.receipts[0].result.expectOk().expectUint(1);
    block.receipts[1].result.expectOk().expectUint(2);
    block.receipts[2].result.expectOk().expectUint(3);
  }
});

Clarinet.test({
  name: "User can subscribe to multiple different plans",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const deployer = accounts.get('deployer')!;
    const wallet1 = accounts.get('wallet_1')!;

    // Create multiple plans
    let block = chain.mineBlock([
      Tx.contractCall('subscriptions', 'create-plan', [
        types.ascii("Plan A"),
        types.ascii("First plan"),
        types.uint(5000000),
        types.uint(PERIOD_MONTHLY)
      ], deployer.address),
      Tx.contractCall('subscriptions', 'create-plan', [
        types.ascii("Plan B"),
        types.ascii("Second plan"),
        types.uint(8000000),
        types.uint(PERIOD_MONTHLY)
      ], deployer.address)
    ]);

    // User subscribes to both
    block = chain.mineBlock([
      Tx.contractCall('subscriptions', 'subscribe', [
        types.uint(1),
        types.bool(true)
      ], wallet1.address),
      Tx.contractCall('subscriptions', 'subscribe', [
        types.uint(2),
        types.bool(true)
      ], wallet1.address)
    ]);

    block.receipts[0].result.expectOk();
    block.receipts[1].result.expectOk();
  }
});

Clarinet.test({
  name: "Receipt generation works correctly",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const deployer = accounts.get('deployer')!;
    const wallet1 = accounts.get('wallet_1')!;

    // Create plan and subscribe
    let block = chain.mineBlock([
      Tx.contractCall('subscriptions', 'create-plan', [
        types.ascii("Receipt Plan"),
        types.ascii("Testing receipts"),
        types.uint(10000000),
        types.uint(PERIOD_MONTHLY)
      ], deployer.address),
      Tx.contractCall('subscriptions', 'subscribe', [
        types.uint(1),
        types.bool(true)
      ], wallet1.address)
    ]);

    const subscribeResult = block.receipts[1].result.expectOk().expectTuple();
    assertExists(subscribeResult['receipt']);
  }
});
