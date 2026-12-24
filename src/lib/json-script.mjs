// JSON for inline <script> tags. Escaping "<" stops a value containing "</script>"
// from closing the tag early; JSON.parse reads \u003c back as "<".
export const jsonScript = (value) => JSON.stringify(value).replace(/</g, "\\u003c");
