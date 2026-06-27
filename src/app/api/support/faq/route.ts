import { NextResponse } from 'next/server';

const KNOWLEDGE_BASE = [
  {
    id: 'faq_1',
    category: 'BROKER CONNECTION',
    question: 'How do I connect my Zerodha Kite account?',
    answer: 'Go to your broker settings page, select Zerodha Kite, and click "Connect". You will be redirected to Zerodha\'s login portal to authenticate. Once completed, your access token will be encrypted and stored securely.'
  },
  {
    id: 'faq_2',
    category: 'BILLING',
    question: 'What happens when my Pro trial expires?',
    answer: 'After 14 days, your Pro trial will expire. You will be automatically downgraded to the Free Tier, which limits trade logs to 100 and imports to 5 per month. No charges are applied unless you explicitly upgrade.'
  },
  {
    id: 'faq_3',
    category: 'SECURITY',
    question: 'Are my broker credentials secure?',
    answer: 'Yes. All broker authentication tokens are fully encrypted at rest using AES-256 before writing to the database. We never store your raw password or secret keys.'
  },
  {
    id: 'faq_4',
    category: 'TRADING METRICS',
    question: 'Why does my win rate show 0%?',
    answer: 'ZellaOS calculates metrics based on CLOSED trades only. Please check if your logged trades have an exit price and status set to "CLOSED".'
  },
  {
    id: 'faq_5',
    category: 'BILLING',
    question: 'Do you charge tax on subscriptions?',
    answer: 'Yes. A standard 18% Goods & Services Tax (GST) is applied to all subscriptions for users in compliance with national tax policies.'
  }
];

export async function GET() {
  return NextResponse.json({ success: true, faq: KNOWLEDGE_BASE });
}
