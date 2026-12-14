# Mythborn public Worker release

Main and pull requests run checks only. Staging is a separate, manual GitHub Actions workflow on main. It bundles the same public recovery runtime and uploads a single candidate to the existing Mythborn Worker; it does not shift live traffic. The signed-in owner checks the candidate and handles any eventual promotion separately. Keep the prior working version available for rollback.

Use a dedicated Cloudflare credential scoped to the Mythborn Worker only, with an expiration and no database, DNS, account administration, or other service permissions. Save it as MYTHBORN_WORKER_RELEASE_TOKEN as an environment secret in GitHub environment `mythborn-worker-release`, which must allow only the `main` branch. Do not make the token a repository-wide secret. Never paste it into a commit or chat. Test staging and verification with the new credential before retiring the older credential.

The public Worker binds only ASSETS. Membership, OAuth and payment endpoints remain unavailable and no birth data is sent by the public calculation tools. There are no automated migrations, preview deployments or Worker deletions in this workflow. If a database migration is explicitly approved later, make it a separate reviewed operation with its own short-lived credential and backup, never a prerequisite for publishing public content.

Do not merge this replacement or retire the legacy release credential until the scoped credential and candidate-preview procedure are verified. The current production deployment is not changed by opening a review.
