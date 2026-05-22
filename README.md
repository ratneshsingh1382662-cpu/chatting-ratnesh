# Chatting App

This is an installable browser chat app with a simple Node server.

## What this version can do

- Runs in Chrome on laptop, desktop, or mobile browser.
- Can be installed from Chrome as an app.
- Lets users add contacts by name and phone number.
- Saves shared contacts/messages on the server when deployed with `server.js`.

## To make it work from any system

You must host it online on a Node hosting service, for example Render, Railway, or a VPS.

Static-only hosting such as Netlify Drop or GitHub Pages can show the screen, but it cannot run the shared chat server.

## Local testing

On Windows, double-click:

`start-windows.bat`

Then open:

`http://127.0.0.1:4173`

## Install from Chrome

After opening the hosted `https://...` link in Chrome:

1. Open Chrome menu.
2. Choose `Save and share`.
3. Choose `Install page as app`.
4. Click `Install`.

## Render deployment outline

1. Upload this folder to GitHub.
2. Create a new Render Web Service from that repository.
3. Use `npm start` as the start command.
4. Render will give you a public `https://...onrender.com` link.
5. Share that link with anyone.
