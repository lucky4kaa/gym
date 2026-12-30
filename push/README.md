# Rest timer notifications

A small Cloudflare Worker for the gym tracker. A web app on a locked phone cannot run a timer, so the app asks this server to send a push notification when the rest is over.

It stores only the push address of the phone, the end time and the text of the notification, and deletes them after sending. It never sees workouts, accounts or tokens. It creates its own signing keys on the first request, so there is nothing to configure.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/lucky4kaa/gym/tree/main/push)

After deploying, put the `workers.dev` address into `PUSH` and the `connect-src` rule in `index.html`.
