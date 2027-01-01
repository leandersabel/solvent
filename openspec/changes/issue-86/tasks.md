## 1. Own certificate
- [ ] 1.1 Read the HTTPS settings, refuse both ways at once, serve HTTPS with cheroot and reload a renewed certificate, logging why on failure
- [ ] 1.2 Expose the port and settings in the Dockerfile docs and `truenas/app.yaml` comments

## 2. Let's Encrypt
- [ ] 2.1 Fetch a certificate over ACME HTTP-01, store it in the data folder, renew before expiry, log failures
- [ ] 2.2 Contact Let's Encrypt only when a domain is chosen

## 3. Documentation
- [ ] 3.1 README: how to serve HTTPS, what Let's Encrypt needs, Let's Encrypt as an outside contact
