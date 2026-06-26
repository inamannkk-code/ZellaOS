import { BrokerConnector, BrokerAuthSession } from './brokerConnector';
import crypto from 'crypto';

export class ZerodhaConnector implements BrokerConnector {
  private apiKey: string;
  private apiSecret: string;
  private isMock: boolean;

  constructor() {
    this.apiKey = process.env.ZERODHA_API_KEY || 'mock_api_key';
    this.apiSecret = process.env.ZERODHA_API_SECRET || 'mock_api_secret';
    this.isMock = this.apiKey === 'mock_api_key' || this.apiSecret === 'mock_api_secret';
  }

  getAuthUrl(): string {
    return `https://kite.zerodha.com/connect/login?api_key=${this.apiKey}&v=3`;
  }

  async connect(requestToken: string): Promise<BrokerAuthSession> {
    if (this.isMock || requestToken.startsWith('mock_')) {
      // Simulate OAuth connection
      return {
        brokerUserId: 'ZR1234',
        accessToken: `mock_access_token_${crypto.randomBytes(16).toString('hex')}`,
        refreshToken: `mock_refresh_token_${crypto.randomBytes(16).toString('hex')}`,
        expiresIn: 86400 // 1 day
      };
    }

    // Direct Kite Connect Session Token API call
    const checksum = crypto
      .createHash('sha256')
      .update(this.apiKey + requestToken + this.apiSecret)
      .digest('hex');

    const res = await fetch('https://api.kite.trade/session/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'X-Kite-Version': '3'
      },
      body: new URLSearchParams({
        api_key: this.apiKey,
        request_token: requestToken,
        checksum: checksum
      })
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Zerodha OAuth connection failed: ${errText}`);
    }

    const data = await res.json();
    return {
      brokerUserId: data.data.user_id,
      accessToken: data.data.access_token,
      refreshToken: data.data.refresh_token,
      expiresIn: 86400
    };
  }

  async disconnect(brokerAccountId: string): Promise<boolean> {
    // In production, we could call Zerodha session delete API
    return true;
  }

  async refreshToken(refreshToken: string): Promise<string> {
    if (this.isMock || refreshToken.startsWith('mock_')) {
      return `mock_access_token_${crypto.randomBytes(16).toString('hex')}`;
    }

    const checksum = crypto
      .createHash('sha256')
      .update(this.apiKey + refreshToken + this.apiSecret)
      .digest('hex');

    const res = await fetch('https://api.kite.trade/session/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'X-Kite-Version': '3'
      },
      body: new URLSearchParams({
        api_key: this.apiKey,
        refresh_token: refreshToken,
        checksum: checksum
      })
    });

    if (!res.ok) {
      throw new Error('Zerodha token refresh failed');
    }

    const data = await res.json();
    return data.data.access_token;
  }

  async syncTrades(brokerAccountId: string, accessToken: string, lastSync: Date | null): Promise<any[]> {
    if (accessToken.startsWith('mock_')) {
      // Return simulated Zerodha trades
      return [
        {
          trade_id: 't_z_001',
          order_id: 'o_z_001',
          symbol: 'RELIANCE',
          exchange: 'NSE',
          segment: 'EQUITY_DELIVERY',
          product: 'CNC',
          transaction_type: 'BUY',
          quantity: 10,
          price: 2450.00,
          trade_timestamp: new Date(Date.now() - 3600000 * 24 * 5).toISOString(), // 5 days ago
          brokerage: 0,
          stt: 24.50,
          gst: 0,
          exchange_charges: 0.85,
          sebi_charges: 0.02,
          stamp_duty: 3.68
        },
        {
          trade_id: 't_z_002',
          order_id: 'o_z_002',
          symbol: 'RELIANCE',
          exchange: 'NSE',
          segment: 'EQUITY_DELIVERY',
          product: 'CNC',
          transaction_type: 'SELL',
          quantity: 10,
          price: 2510.00,
          trade_timestamp: new Date(Date.now() - 3600000 * 24 * 2).toISOString(), // 2 days ago
          brokerage: 0,
          stt: 25.10,
          gst: 0,
          exchange_charges: 0.87,
          sebi_charges: 0.02,
          stamp_duty: 0
        }
      ];
    }

    const res = await fetch('https://api.kite.trade/trades', {
      headers: {
        'X-Kite-Version': '3',
        'Authorization': `token ${this.apiKey}:${accessToken}`
      }
    });

    if (!res.ok) throw new Error('Failed to fetch trades from Zerodha');
    const responseData = await res.json();
    
    // Normalize and filter trades executed after lastSync
    return (responseData.data || []).map((t: any) => ({
      trade_id: t.trade_id,
      order_id: t.order_id,
      symbol: t.tradingsymbol,
      exchange: t.exchange,
      segment: t.segment || 'EQUITY_DELIVERY', // Fallback or parse product
      product: t.product,
      transaction_type: t.transaction_type,
      quantity: parseInt(t.quantity),
      price: parseFloat(t.price),
      trade_timestamp: t.fill_timestamp || t.exchange_timestamp,
      brokerage: parseFloat(t.brokerage || 0),
      stt: parseFloat(t.stt || 0),
      gst: parseFloat(t.gst || 0),
      exchange_charges: parseFloat(t.exchange_charges || 0),
      sebi_charges: parseFloat(t.sebi_charges || 0),
      stamp_duty: parseFloat(t.stamp_duty || 0)
    }));
  }

  async syncOrders(brokerAccountId: string, accessToken: string, lastSync: Date | null): Promise<any[]> {
    if (accessToken.startsWith('mock_')) {
      return [
        {
          order_id: 'o_z_001',
          symbol: 'RELIANCE',
          exchange: 'NSE',
          order_type: 'MARKET',
          transaction_type: 'BUY',
          quantity: 10,
          price: 2450.00,
          status: 'COMPLETE',
          order_timestamp: new Date(Date.now() - 3600000 * 24 * 5).toISOString()
        },
        {
          order_id: 'o_z_002',
          symbol: 'RELIANCE',
          exchange: 'NSE',
          order_type: 'LIMIT',
          transaction_type: 'SELL',
          quantity: 10,
          price: 2510.00,
          status: 'COMPLETE',
          order_timestamp: new Date(Date.now() - 3600000 * 24 * 2).toISOString()
        }
      ];
    }

    const res = await fetch('https://api.kite.trade/orders', {
      headers: {
        'X-Kite-Version': '3',
        'Authorization': `token ${this.apiKey}:${accessToken}`
      }
    });

    if (!res.ok) throw new Error('Failed to fetch orders from Zerodha');
    const responseData = await res.json();
    return (responseData.data || []).map((o: any) => ({
      order_id: o.order_id,
      symbol: o.tradingsymbol,
      exchange: o.exchange,
      order_type: o.order_type,
      transaction_type: o.transaction_type,
      quantity: parseInt(o.quantity),
      price: parseFloat(o.price || o.average_price),
      status: o.status,
      order_timestamp: o.order_timestamp
    }));
  }

  async syncPositions(brokerAccountId: string, accessToken: string): Promise<any[]> {
    if (accessToken.startsWith('mock_')) {
      return [
        {
          symbol: 'SBIN',
          quantity: 50,
          average_price: 580.00,
          current_price: 592.50,
          unrealized_pnl: 625.00
        }
      ];
    }

    const res = await fetch('https://api.kite.trade/portfolio/positions', {
      headers: {
        'X-Kite-Version': '3',
        'Authorization': `token ${this.apiKey}:${accessToken}`
      }
    });

    if (!res.ok) throw new Error('Failed to fetch positions from Zerodha');
    const responseData = await res.json();
    const netPositions = responseData.data?.net || [];
    return netPositions.map((p: any) => ({
      symbol: p.tradingsymbol,
      quantity: parseInt(p.quantity),
      average_price: parseFloat(p.average_price),
      current_price: parseFloat(p.last_price),
      unrealized_pnl: parseFloat(p.unrealized_pnl || ((parseFloat(p.last_price) - parseFloat(p.average_price)) * parseInt(p.quantity)))
    }));
  }

  async syncHoldings(brokerAccountId: string, accessToken: string): Promise<any[]> {
    if (accessToken.startsWith('mock_')) {
      return [
        {
          symbol: 'TATASTEEL',
          isin: 'INE081A01018',
          quantity: 100,
          average_price: 112.50,
          current_price: 120.30,
          market_value: 12030.00,
          unrealized_pnl: 780.00
        }
      ];
    }

    const res = await fetch('https://api.kite.trade/portfolio/holdings', {
      headers: {
        'X-Kite-Version': '3',
        'Authorization': `token ${this.apiKey}:${accessToken}`
      }
    });

    if (!res.ok) throw new Error('Failed to fetch holdings from Zerodha');
    const responseData = await res.json();
    return (responseData.data || []).map((h: any) => ({
      symbol: h.tradingsymbol,
      isin: h.isin,
      quantity: parseInt(h.quantity),
      average_price: parseFloat(h.average_price),
      current_price: parseFloat(h.last_price),
      market_value: parseFloat(h.quantity) * parseFloat(h.last_price),
      unrealized_pnl: parseFloat(h.pnl)
    }));
  }

  async syncFunds(brokerAccountId: string, accessToken: string): Promise<any> {
    if (accessToken.startsWith('mock_')) {
      return {
        available_cash: 500000.00,
        margin_used: 0.00
      };
    }

    const res = await fetch('https://api.kite.trade/user/margins', {
      headers: {
        'X-Kite-Version': '3',
        'Authorization': `token ${this.apiKey}:${accessToken}`
      }
    });

    if (!res.ok) throw new Error('Failed to fetch margin/funds from Zerodha');
    const responseData = await res.json();
    return {
      available_cash: parseFloat(responseData.data?.equity?.available?.cash || 0),
      margin_used: parseFloat(responseData.data?.equity?.used?.debits || 0)
    };
  }
}
