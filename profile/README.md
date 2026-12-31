# Profile cards

Edit profile/config.json to change the profile text, links, stack, projects, colors and portrait crop.
The portraitBackground.strength value controls the soft background tint from 0 to 1.
The portrait is the supplied photo saved in profile/portrait.jpg. To use another photo,
place it in profile/ and set the portrait filename and normalized crop coordinates in the config.

Use Node.js 22 or newer.

    npm ci
    npm run fetch
    npm run render
    npm test
    npm run preview

The preview listens on http://127.0.0.1:4173 and shows both themes at a GitHub-style README width.
Set PORT to change the port.

Fetch uses GITHUB_TOKEN for GitHub GraphQL. With no token it exits successfully without fetching.
The generated files then use the saved public calendar in profile/stats.json and clearly
label illustrative values for metrics and language sizes that were unavailable. If the
saved calendar belongs to another user, the renderer uses labeled sample data throughout.
The workflow fetches fresh data using the built-in token. The token and fetched JSON are
never committed. GitHub determines which contribution counts are visible to the token.

README.md and profile/cards are generated. Commit them together with the config and
package-lock.json. JetBrains Mono is distributed under the license in JetBrainsMono-OFL.txt.
