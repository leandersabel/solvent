# ASVS

Solvent is verified against OWASP ASVS 5.0.0 at level 2. Security criteria in `requirements.md` carry the ASVS requirement they satisfy.

## Deviations

| Requirement | Solvent does |
|---|---|
| V6.3.3 multi-factor or combined factors | One factor, the password |
| V6.2.12 breached-password check | Not performed. Registration scores length and entropy only |
| V13.3.1 secrets management solution | `SECRET_KEY` is injected through the environment |
| V16.4.3 logs sent to a separate system | Not shipped. Log shipping is the operator's choice |
| V14.2.1 no sensitive data in the URL | The invite token travels in the registration URL's query string. Access logs never record it |
