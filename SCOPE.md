# Scope

_In progress: assumptions and the other limits are added in step 27 of the [plan](plan.md)._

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
