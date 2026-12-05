+++
# Text for the web-kit page on Ondřej Brém's personal site (personal-site/build.py reads it).
# Theme, role labels and whether it is shown are set in personal-site/projects.toml.
summary = "Reusable plain ES modules for static web apps, such as a Send feedback kit and storing an app's items in GitHub repos."
period = "2026"
status = "Used by Protogames and Ultimate Playbook"
links = [
  { label = "Open the demos", url = "https://bremondr.github.io/web-kit/" },
  { label = "Source on GitHub", url = "https://github.com/bremondr/web-kit" },
]
+++
Modules for static web apps with no dependencies, no build step and no server, each released on its own with numbered versions.

- **feedback-kit**: "Send feedback" opens a GitHub or GitLab issue filled in with what was on screen, plus a picture to draw on
- **git-store-kit**: an app's items as JSON files in GitHub repos, one file per item, every save a commit

It also holds pull request previews on GitHub Pages and a starter template for new projects.
