# Workshop image collection

Created with the built-in image-generation tool. Six original concept illustrations appear in 18 placements: six in the homepage gallery and three on each detail page. They are labelled as concept illustrations, not event photographs. Files are saved in `assets/workshop/` as 480, 960 and 1440 pixel WebP variants, 736 KiB combined. Original generated PNGs remain at their source paths in `image-sources.json`. `optimize-images.mjs` creates the responsive assets using Sharp without changing image content.

The images have explicit dimensions, descriptive alt text, responsive srcset/sizes, asynchronous decoding and lazy loading. Desktop gallery and mobile content layouts were checked; all 18 placements loaded. Browser tests passed for all five event pages at six phone/tablet widths. Main site and shop were not changed by this update. No push or deployment.

## Prompt set

Discovery prompt: Create a premium editorial 3D illustration for a student AI workshop website. Wide landscape 3:2 composition. On a warm charcoal black background, a beautifully arranged tactile miniature learning desk: golden yellow notebook, pencil, small translucent honey-colored interconnected learning nodes floating above the notebook, curved paper sheets and soft graphite blocks. Sophisticated minimalist studio product photography of an obviously illustrative scene, physically based materials, subtle film grain, generous negative space, warm soft side lighting, striking but calm. Restrained golden yellow #ffcc32, charcoal #171918, warm ivory. No text, no letters, no logos, no watermark, no real people. Theme: discovering how AI learns through playful notebook activities.

The other five prompts used this exact shared structure, inserting the subject below after “Depict”:

Premium editorial 3D illustration for a student AI workshop website, wide landscape 3:2 composition. Depict [subject]. Clearly conceptual illustration with high-end studio product photography materials. Warm charcoal black seamless background, gold yellow #ffcc32, ivory and graphite. Soft cinematic side light, tactile paper and frosted glass, refined minimalist composition with breathing room, coherent design collection. No text, letters, logos, watermark or real people.

- Agents: a miniature laptop with a blank graphite screen surrounded by connected floating golden modules, a glass memory cube, a tool wheel and small branching paths. Theme: building a useful AI agent
- Teamwork: five sculptural golden and ivory abstract human-like figures arranged around a round charcoal work table, notebook cards and thin golden connecting lines. Theme: small teams learning together, inclusive and welcoming
- Testing: a beautiful branching miniature pathway of graphite stepping stones, golden check tokens, a translucent magnifying lens and a tiny glass shield. Theme: testing an AI agent and finding mistakes
- Creative: a golden folded paper flower emerging from an ivory sketchbook beside sculptural sound waves and translucent picture frames without any picture or text. Theme: creative AI and clear prompts
- Showcase: a miniature dark presentation stage with a warm yellow circular spotlight, an elegant abstract golden sculpture and three small geometric podiums. Theme: sharing ideas and celebrating learning, no real award promises
