interface Settings {
  apiUrl: string;
  keycloak: { url: string; realm: string; clientId: string };
}

declare global {
  /** Set by settings.js, which the web server fills in for each environment. */
  var feedbackhubSettings: Settings | undefined;
}

const localDevelopment: Settings = {
  apiUrl: 'http://localhost:3000/api',
  keycloak: {
    url: 'http://localhost:8080',
    realm: 'feedbackhub',
    clientId: 'feedbackhub-web',
  },
};

/** Public addresses only. Everything here is visible in the browser. */
export const environment = globalThis.feedbackhubSettings ?? localDevelopment;
