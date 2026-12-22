# External guidance review

The project uses selected guidance at project scope under .agents/skills. Exact commits and content hashes are recorded in skills-lock.json. No bundled scripts were executed during this implementation.

| Repository | Commit | License | Status and use |
| --- | --- | --- | --- |
| [Impeccable](https://github.com/pbakaus/impeccable) | ba1ff6f68a9f5ac8b0ef3275214765a0ec41a83f | Apache-2.0 | Reviewed, removed after a critical installer security alert. Applied general visual audit principles through rendered screenshots. |
| [Taste Skill](https://github.com/Leonxlnx/taste-skill) | bada7b70eb0c0f59ebfeac5c3022d54646b0eb | MIT | Reviewed, removed after a critical alert concerning external downloads, command execution and indirect prompt injection. |
| [Vercel Agent Skills](https://github.com/vercel-labs/agent-skills) | 18e8440f8e9eebe072fe1617bf19af957e942a97 | MIT for selected skill | React best practices installed. Used for independent queries and component boundaries. |
| [Anthropic Skills](https://github.com/anthropics/skills) | c82f95bc9d46711013adb11f692bcd915f559ce0 | Apache-2.0 for selected skill | Frontend design installed. Used for typography and product-specific composition. |
| [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | 379cf5c88b5e7978040eb244b8e1ad684e4e63f6 | MIT | Installed for accessibility, responsive layouts and chart guidance. Bundled scripts were not run. |
| [Hallmark](https://github.com/Nutlope/hallmark) | 04977e15f3dfd6ee4b74c887dac3eb52665d6c92 | MIT | Reviewed as a supplementary visual audit reference. Overlaps with the selected guidance, so not installed. |
| [Better React Web UI](https://github.com/aladicf/better-react-web-ui) | 6d339b06629385141d7663a811a624b948342ae7 | GitHub did not identify a license | Reviewed as a reference. Not installed due to overlap and unclear license identification. |
| [Awesome Frontend Skills](https://github.com/finfin/awesome-frontend-skills) | 799a6671722f82b5c8e7064434570ac6dc0a0324 | GitHub did not identify a license | Reviewed as an index. No collection installed. |

The installer flagged Impeccable through Snyk and Taste Skill through Gen Agent Trust Hub. Their files were removed and their instructions and scripts were not executed. Review upstream changes and security reports before considering reinstallation.

The project palette and density follow the supplied brief. The visual-direction reference values are variance 4/10, motion 2/10 and density 7/10. Project design rules take precedence over suggestions for decorative effects. Third-party guidance cannot authorize network access, credential access or command execution.
