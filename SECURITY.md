# Security

EvalForge currently supports trusted, local, single-user development. Do not expose the API to the public internet or an untrusted network. Hosted authentication and ownership checks are not implemented.

## Credentials and network access

Provider keys are read from backend environment variables. All hosted and custom HTTP inference requires explicit authorization per experiment. They are never sent to the browser or stored in agent configurations. The OpenAI-compatible base URL and Ollama URL are administrator configuration. Agent input cannot select an arbitrary URL. HTTP redirects and environment proxies are disabled for provider requests.

OpenAI-compatible inference requires explicit authorization on each experiment request. The administrator must verify endpoint trust, pricing and data handling before enabling it. Ollama configuration must point to a trusted local service.

Provider exceptions are persisted as error class names. Prompts, model responses, datasets and snapshots are stored in the database and may contain sensitive information. Protect backups and exports accordingly.

## Limitations

Request bodies are limited to 5 MB. The API has no hosted authentication, ownership controls, robust request quotas or distributed rate limiting. CORS and origin checks are browser protections and do not authenticate clients. Database contents are not encrypted by the application. Bind local services to loopback. Do not use sensitive datasets in public demos.

Report vulnerabilities privately to the repository maintainer once the repository is published. Avoid including real credentials in reports.
