# Family management

Family membership is independent of application administration. Each family has
one or more parents and any number of members. An account can belong to multiple
families. Application admins receive no implicit family access.

All endpoints require an active signed-in account. Family-specific endpoints
check membership using the family ID and the current user's ID.

| Method | Endpoint                                | Access           | JSON body            |
| ------ | --------------------------------------- | ---------------- | -------------------- |
| GET    | /api/families                           | Signed in        |                      |
| POST   | /api/families                           | Signed in        | name                 |
| PATCH  | /api/families/:familyId                 | Parent           | name                 |
| DELETE | /api/families/:familyId                 | Parent           |                      |
| GET    | /api/families/:familyId/members         | Member or parent |                      |
| POST   | /api/families/:familyId/members         | Parent           | email, optional role |
| PATCH  | /api/families/:familyId/members/:userId | Parent           | role                 |
| DELETE | /api/families/:familyId/members/:userId | Parent           |                      |

Create assigns the creator the parent role in a single D1 batch. Adding an
existing account requires a verified email and an active user. The default
role is member. Only parent and member are valid roles. Parents cannot remove
or demote the last parent unless the family itself is deleted. A parent may
permanently delete the family after confirmation; the existing foreign key
cascades to its memberships, not user accounts or other families. The selected
family falls back to another accessible family (or no family) after refresh.
Mutation statements recheck active membership
inside the database operation. Conflicting changes return HTTP 409.

The existing family and family_member tables from migration 0002 are used.
No new migration or production data changes are required for these endpoints.
The responsive /family screen is accessible from the main navigation and profile.
The selected family ID is stored locally under the authenticated user ID, and
validated against current memberships whenever the family list is refreshed.
Parent-only controls reflect the selected membership; server authorization remains
required for every action. The family list includes member counts. Future
family-owned resources must use requireAuth and requireTenant and scope every
query by the resulting familyId.
