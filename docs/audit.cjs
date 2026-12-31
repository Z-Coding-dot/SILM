const ts = require("../mobile/node_modules/typescript");
const fs = require("node:fs");
const root = "mobile/";
const files = ["app", "components", "constants", "src"]
  .flatMap((d) =>
    fs
      .readdirSync(root + d, { recursive: true })
      .filter((f) => /\.tsx?$/.test(f))
      .map((f) => d + "/" + f.replaceAll("\\", "/")),
  )
  .sort();
// The baseline appendix stays immutable. Recheck indices after changing any JSX.
const remote = new Set([
  2, 3, 4, 17, 20, 27, 32, 33, 34, 42, 43, 44, 45, 46, 51, 53, 55, 58, 60, 64,
  65, 68, 69, 70, 71, 72, 76, 79, 80, 82, 85, 87, 89, 93, 94, 95, 96, 97,
  98, 103, 104, 105, 106, 107, 108, 109, 110, 114, 115, 118, 122, 126, 127, 131,
  133, 134, 136, 139, 141, 143, 144, 148, 153, 155, 159, 165, 167, 168,
  170, 171, 178, 180, 186, 187, 188, 189, 190, 203, 210, 213, 214, 215, 217,
  221, 223, 225, 226, 227, 229, 231, 235, 236, 237, 241, 242, 244, 245,
  246, 250, 251, 252, 253, 262, 277, 279, 281, 286, 293, 297, 298, 299, 300,
  302, 303, 308, 313, 314, 315, 318, 319,
]);
const tested = new Set([
  2, 17, 20, 27, 32, 33, 34, 42, 43, 46, 51, 53, 55, 65, 68, 70, 72, 76, 87, 89,
  93, 94, 95, 96, 97, 103, 106, 107, 108, 118, 133, 134, 136, 139, 143, 153,
  159, 165, 167, 168, 170, 171, 178, 180, 188, 189, 190, 203, 217, 221, 223,
  225, 226, 227, 229, 235, 237, 241, 242, 246, 250, 251, 262, 277, 279, 281,
  293, 297, 299, 300, 303, 313, 314,
]);
// Extra browser coverage recorded by scenario. Shared handlers are counted once.
const scenarios = {
  pages: [
    44, 45, 58, 60, 104, 105, 109, 110, 115, 148, 155, 231, 236, 244, 245, 252,
    253,
  ],
  home: [69, 71],
  retry: [64, 80, 82, 85, 126, 131, 141],
  clips: [114, 210, 213, 214, 215, 318, 319],
  pagination: [98, 122, 127, 144],
  reels: [286, 298, 302, 308, 315],
};
for (const ids of Object.values(scenarios))
  for (const id of ids) {
    if (!remote.has(id)) throw Error("Unknown integration " + id);
    tested.add(id);
  }
const simulated = new Set([3, 4, 186, 187]);
const callbacks = new Set([79]);
// Keep reviewed IDs stable when inserting controls. The shared menu now dispatches Archive.
const additions = new Map([[117,335],[119,328],[128,329],[130,336],[147,337],[237,330],[241,331],[301,338],[312,332],[313,333],[314,334]]);
remote.delete(143);
tested.delete(143);
remote.add(334);
tested.add(334);
remote.add(331);
const classes = [];
const sites = [];
let block = "";
let out = "",
  count = 0,
  interactive = 0,
  id = 0,
  screens = 0;
for (const file of files) {
  const source = ts.createSourceFile(
    file,
    fs.readFileSync(root + file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
  );
  if (
    /^app\/.+\.tsx$/.test(file) &&
    !file.endsWith("_layout.tsx") &&
    !file.endsWith("+html.tsx")
  )
    screens++;
  if (process.argv.includes("--review") && file.endsWith(".tsx"))
    console.log(file);
  const tags = new Set(),
    events = [];
  function visit(n) {
    if (ts.isJsxOpeningElement(n) || ts.isJsxSelfClosingElement(n))
      tags.add(n.tagName.getText());
    if (
      (ts.isJsxAttribute(n) &&
        /^(on[A-Z]|href$|action$)/.test(n.name.getText())) ||
      (ts.isCallExpression(n) &&
        /^Gesture\./.test(n.expression.getText()) &&
        ts.isPropertyAccessExpression(n.expression) &&
        n.expression.expression.getText() === "Gesture")
    ) {
      block = "Support";
      events.push(
        "- L" +
          (source.getLineAndCharacterOfPosition(n.getStart()).line + 1) +
          " `" +
          n.getText().replace(/\s+/g, " ").replaceAll("`", "'") +
          "`",
      );
      count++;
      if (
        !ts.isJsxAttribute(n) ||
        /^(on(Press|LongPress|SubmitEditing|ChangeText|ValueChange|RequestClose|EndReached|Refresh)|href|action)$/.test(
          n.name.getText(),
        )
      ) {
        interactive++;
        sites.push(file + " " + n.getText().replace(/\s+/g, " "));
        // Home reuses the old send-on-Enter slot. Reply is now shared across post and reel menus.
        const previousId = id;
        const added = additions.get(interactive - 1);
        if (added) id = added;
        else do { id++; } while ([37, 135, 138, 154, 161, 162, 163, 164, 166, 220, 292, 295, 296, 309, 312].includes(id));
        block = remote.has(id)
          ? tested.has(id)
            ? "Exercised"
            : simulated.has(id)
              ? "Simulated"
              : callbacks.has(id)
                ? "Callback"
                : "Review"
          : "Local";
        classes.push(block);
        events[events.length - 1] = events
          .at(-1)
          .replace("- L", "- " + id + " " + block + " L");
        if (process.argv.includes("--review"))
          console.log(
            id,
            n
              .getText()
              .replace(/\s+/g, " ")
              .replace(/^onPress=\{\(\) => /, "")
              .slice(0, 30),
          );
        if (added) id = previousId;
      }
    }
    ts.forEachChild(n, visit);
  }
  visit(source);
  out +=
    "\n## " +
    file +
    "\n\n" +
    [...tags].join(", ") +
    "\n\n" +
    events.join("\n") +
    "\n";
}
const signature = require("node:crypto")
  .createHash("sha256")
  .update(sites.join("\n"))
  .digest("hex");
if (
  signature !==
  "2f562a3504f869459eb8fb93302ebe208a27bd6c25230cc833967d17fcd861f3"
)
  throw Error(
    "Review handler ordering and evidence before regenerating the appendix",
  );
if (interactive !== 323)
  throw Error("Review control classifications for changed JSX");
console.log({
  screens,
  count,
  interactive,
  remote: remote.size,
  exercised: tested.size,
  simulated: simulated.size,
  callbackOnly: callbacks.size,
  local: classes.filter((x) => x === "Local").length,
});
fs.writeFileSync(
  "docs/frontend-controls-current.md",
  "# Source cross-reference\n\n" +
    files.length +
    " source files, " +
    count +
    " callback, link and gesture sites including forwarded props and layout events. These are source occurrences, not distinct user actions. See the integration matrix for behavior. Run node docs/audit.cjs --current from the repository root. " +
    screens +
    " screens. " +
    interactive +
    " primary input, activation, pagination, link, close and gesture sites. See [audit definitions](backend-integration-final-report.md).\n" +
    out,
);
