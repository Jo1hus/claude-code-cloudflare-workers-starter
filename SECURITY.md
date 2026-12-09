# Security policy

The latest tagged release receives fixes. Report a potential security issue by opening a private report in the repository's Security tab when private vulnerability reporting is enabled. If that option is unavailable, use a private contact method provided by the maintainer and keep sensitive details out of public issues.

Use anonymized request samples and include the version, affected behavior, and observed impact. Omit credentials, access tokens, real prompts, and private Cloudflare account details.

The demo uses an example token and listens on loopback. Keep the production token in a Worker secret. A public client should call its own authenticated backend rather than embed a shared Worker token.
