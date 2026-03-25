import * as dotenv from 'dotenv';
dotenv.config();

export const config = {
  azure: {
    clientId: process.env.AZURE_CLIENT_ID!,
    clientSecret: process.env.AZURE_CLIENT_SECRET!,
    authority: process.env.AZURE_AUTHORITY!,
    scope: process.env.AZURE_SCOPE!,
    siteId: process.env.AZURE_SITE_ID!,
  },
};