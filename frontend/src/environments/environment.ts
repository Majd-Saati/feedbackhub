/** Public addresses only. Everything here is visible in the browser. */
export const environment = {
  apiUrl: 'http://localhost:3000/api',
  keycloak: {
    url: 'http://localhost:8080',
    realm: 'feedbackhub',
    clientId: 'feedbackhub-web',
  },
};
