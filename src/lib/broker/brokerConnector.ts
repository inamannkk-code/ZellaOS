export interface BrokerAuthSession {
  brokerUserId: string;
  accessToken: string;
  refreshToken?: string;
  expiresIn: number;
}

export interface BrokerConnector {
  getAuthUrl(): string;
  connect(requestToken: string): Promise<BrokerAuthSession>;
  disconnect(brokerAccountId: string): Promise<boolean>;
  refreshToken(refreshToken: string): Promise<string>;
  syncTrades(brokerAccountId: string, accessToken: string, lastSync: Date | null): Promise<any[]>;
  syncOrders(brokerAccountId: string, accessToken: string, lastSync: Date | null): Promise<any[]>;
  syncPositions(brokerAccountId: string, accessToken: string): Promise<any[]>;
  syncHoldings(brokerAccountId: string, accessToken: string): Promise<any[]>;
  syncFunds(brokerAccountId: string, accessToken: string): Promise<any>;
}
