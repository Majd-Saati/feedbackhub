# Scope

What FeedbackHub covers, what it assumes, what was left out on purpose, and what could come next.

## Covered

Employees sign in, submit, search, vote and comment. Admins triage requests, approve comments, and manage categories, statuses, settings and invitations. The [README](README.md#what-works) has the full list.

## Assumptions

Where the brief left room, the project assumes:

| Topic | Assumption |
|---|---|
| Organization | One company with one shared board. There are no teams or private boards |
| Access | Nothing is public. Everyone signed in can read all requests |
| Roles | Two are enough: user and admin. The admin role is given in Keycloak, not in the app |
| Registration | Open by default. An admin can limit it to email domains or to invited people |
| Submission limit | 5 requests in 24 hours by default, for each user |
| Comments | Visible at once, unless an admin turns approval on. Up to 10 per minute for each user |
| Clients | People use the web app. Other programs do not call the API |
| Deleted accounts | Personal data and votes are removed. Requests and comments stay as "Deleted user", so discussions remain readable |
| Size | A company's internal use, not millions of requests. Counts are calculated when needed |
| Running it | Reviewers run it on their own computer |

## Simplified

| Area | Today | Next step |
|---|---|---|
| Email notifications | Only the author of a request is told, not the people who voted or commented. A failed email is logged, not sent again | A stored queue, and following a request |
| Invitations | The email address is recorded, but the admin tells the person | Send the invitation by email |
| Languages | The web app and emails are in English and Arabic. Keycloak's sign-in page, and the names of categories and statuses, have one language | Translate the sign-in page, and store a name for each language |
| Live updates | Changes by other people appear after a reload | Push changes to open pages |
| Deployment | A local Kubernetes cluster | An overlay for production, with certificates, private secrets, managed databases, backups and a real mail server |

Security limits are listed in [DECISIONS.md](DECISIONS.md#known-limits).

## Left out on purpose

### Uploading profile pictures

**Today:** the database stores only the address of a picture, never the picture itself. Users paste an `https` address from another website. Without one, the app shows their initials.

**Limits of this:**

- Users need another website to host their picture.
- That website can see who views the picture, and can remove it at any time.

**Best option for this project:** a folder on the computer, kept in a Docker volume. The database would keep only the file name. It needs no extra service and little memory, which suits a project that runs on one computer.

**Why it is left out:** the details are still unclear to me, so I did not build it. I may add it later. These points need an answer first:

- On Kubernetes the API runs as several copies, and all of them must reach the same folder. This is simple on one server, but not on several.
- The API's files are read-only today, so the folder needs its own writable volume, and its own backup.
- It changes the API, the database, the web app and the deployment.

**How I would add it:**

1. Send the picture through the API. It checks the size and the real file type, accepts only JPEG, PNG and WebP, and chooses a random file name. SVG is refused, because it can contain scripts.
2. Save the picture in the volume and only its file name in the database. The API builds the address, so a new domain needs no change to the data.
3. Keep the storage code in one place, so the folder can be replaced by object storage without changing the rest.
4. Delete the old picture when it is replaced, and when the account is deleted.

| Option | Assessment |
|---|---|
| **A folder in a Docker volume** | **Best fit here.** Simple, but hard to share between several servers |
| S3-compatible object storage, such as AWS S3 or Cloudflare R2 | Best for production with several servers. Locally it needs one more service; SeaweedFS is a candidate, but it is not tested here |
| Pictures in the database | Makes the database and its backups grow quickly |
| A hosted picture service, such as Cloudinary | Everyone who runs the project would need an account and keys |

## Future directions

None of these is built yet.

### 1. A server, with CI/CD through GitHub Actions

- **On every push:** check the code, run all tests and build the images.
- **On** `main`**, after the checks pass:** publish the images and update the server.
- **Needed first:** a server, a domain with a certificate, a real mail server, backups, and secrets kept outside the repository.

### 2. Browser tests with Playwright

Today's tests cover the API and the web app separately. Playwright would test them together in a real browser: sign in, submit a request, vote, change its status as an admin, and check the result in English and Arabic. These tests could also run in GitHub Actions.
