/**
 * Single configuration source for the JobPilot AI Portfolio entry URL.
 * Local QA uses the verified local HTTP preview URL; public release MUST
 * replace this with the verified HTTPS production URL before publishing.
 */
export const PORTFOLIO_URL = 'http://127.0.0.1:8922/';
export const PORTFOLIO_IS_PUBLIC_URL = /^https:\/\//i.test(PORTFOLIO_URL);
