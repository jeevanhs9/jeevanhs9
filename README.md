<div align="center">

<picture>
  <source media="(prefers-color-scheme: light)" srcset="profile/cards/header-light.svg">
  <img width="100%" alt="Jeevan H S, with a pixel portrait and GitHub contribution squares" src="profile/cards/header.svg">
</picture>

**Jeevan H S · AI & Data Science engineering student**

[GitHub](https://github.com/jeevanhs9) · [LinkedIn](https://www.linkedin.com/in/jeevan-h-s-b84a95339/) · [Instagram](https://www.instagram.com/jeevanx_07_/) · [Email](mailto:jeevan20042002@gmail.com)

</div>

<picture>
  <source media="(prefers-color-scheme: light)" srcset="profile/cards/about-light.svg">
  <img width="100%" alt="About Jeevan" src="profile/cards/about.svg">
</picture>

<picture>
  <source media="(prefers-color-scheme: light)" srcset="profile/cards/stack-light.svg">
  <img width="100%" alt="Technology stack" src="profile/cards/stack.svg">
</picture>

<picture>
  <source media="(prefers-color-scheme: light)" srcset="profile/cards/stats-light.svg">
  <img width="100%" alt="GitHub profile metrics" src="profile/cards/stats.svg">
</picture>

<picture>
  <source media="(prefers-color-scheme: light)" srcset="profile/cards/languages-light.svg">
  <img width="100%" alt="Primary languages across public repositories" src="profile/cards/languages.svg">
</picture>

<picture>
  <source media="(prefers-color-scheme: light)" srcset="profile/cards/streak-light.svg">
  <img width="100%" alt="GitHub contribution calendar and streaks" src="profile/cards/streak.svg">
</picture>

<picture>
  <source media="(prefers-color-scheme: light)" srcset="profile/cards/projects-light.svg">
  <img width="100%" alt="Selected projects" src="profile/cards/projects.svg">
</picture>

- [Krishi Mitra](https://github.com/jeevanhs9/KrishiMitra) · Agriculture marketplace concept
- [Vision AI](https://github.com/jeevanhs9/YOLOv8-Object-Detection) · Object detection
- [MLOps Lab](https://github.com/jeevanhs9/titanic-mlops-ci-cd) · Machine learning workflows
- [Project Jarvis](https://github.com/jeevanhs9/Jarvis-voice-assist) · Voice interaction

<picture>
  <source media="(prefers-color-scheme: light)" srcset="profile/cards/links-light.svg">
  <img width="100%" alt="Find Jeevan on GitHub, LinkedIn, Instagram or by email" src="profile/cards/links.svg">
</picture>

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="profile/cards/footer-light.svg">
    <img width="100%" alt="Built with curiosity by Jeevan H S" src="profile/cards/footer.svg">
  </picture>
  <sub>Contribution data is taken from the public GitHub profile calendar. Cards refresh daily when the scheduled workflow runs.</sub>
</div>

## Updating the profile

Edit `profile/config.json` for the profile text and projects, or replace
`profile/avatar.svg` with a square SVG portrait using a `0 0 400 400` viewBox.
The supplied portrait is embedded directly into the header card.

Node.js 22 or newer is sufficient. No package installation is required.

```sh
node --test profile/generate.test.mjs
node profile/generate.mjs
```

The generator reads the public GitHub repository list and contribution calendar.
Repository stars and primary-language counts cover the public repositories listed
by GitHub. Streaks are calculated within the displayed calendar window. If GitHub
cannot be reached or its calendar format changes, generation fails without replacing
the existing snapshot. To regenerate from the last saved snapshot, use
`node profile/generate.mjs --cached`.
