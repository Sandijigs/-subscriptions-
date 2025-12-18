#!/usr/bin/env node
const CONTRACT = 'ST384CVPNDTYA0E92TKJZQTYXQHNZSWGCAH0ER64E.subscriptions';
const API = 'https://api.testnet.hiro.so';

async function getInfo() {
  console.log('📋 Contract:', CONTRACT);
  const res = await fetch(`${API}/v2/contracts/interface/${CONTRACT}`);
  const data = await res.json();
  console.log('✅ Functions:', data.functions.map(f => f.name).join(', '));
}

getInfo().catch(console.error);
