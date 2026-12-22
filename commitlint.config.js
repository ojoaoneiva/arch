// GitHub Copilot's coding agent always opens its PRs with an empty "Initial plan" commit.
const isCopilotPlanCommit = (message) => message.trim() === "Initial plan";

export default {
  extends: ["@commitlint/config-conventional"],
  ignores: [isCopilotPlanCommit],
};
