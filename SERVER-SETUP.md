# Server Setup

This app is ready to run on your own server.

## If your server is Linux

Upload this folder or `chatting-app.zip` to the server, then run:

```sh
chmod +x deploy-linux.sh
./deploy-linux.sh
```

The app will run on:

```text
http://SERVER-IP:4173
```

For public use, open port `4173` in the server firewall, or connect a domain with Nginx/Apache and HTTPS.

## If your server is Windows

Upload this folder to the server, install Node.js, then double-click:

```text
run-server-windows.bat
```

The app will run on:

```text
http://SERVER-IP:4173
```

## If your server supports Docker

Run:

```sh
docker build -t chatting-app .
docker run -p 4173:4173 chatting-app
```

## Chrome install

After the app is open from a public server link, Chrome can install it:

```text
Chrome menu > Save and share > Install page as app
```
