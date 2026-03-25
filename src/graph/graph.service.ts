import 'cross-fetch/polyfill';
import { Client } from '@microsoft/microsoft-graph-client';
import * as msal from '@azure/msal-node';
import { config } from 'src/config/config';

const cca = new msal.ConfidentialClientApplication({
  auth: {
    clientId: config.azure.clientId,
    authority: config.azure.authority,
    clientSecret: config.azure.clientSecret,
  },
});

export const graphClient = Client.initWithMiddleware({
  authProvider: {
    getAccessToken: async () => {
      const res = await cca.acquireTokenByClientCredential({
        scopes: [config.azure.scope],
      });

      // 🔥 FIX: ensure token exists
      if (!res?.accessToken) {
        throw new Error('Failed to get access token');
      }

      return res.accessToken; // ✅ now always string
    },
  },
});