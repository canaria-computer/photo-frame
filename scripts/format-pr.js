export async function isCurrent(github, context) {
  const original = context.payload.pull_request;
  const { data: current } = await github.rest.pulls.get({
    ...context.repo,
    pull_number: original.number,
  });
  return (
    current.state === "open" &&
    current.head.repo?.id === original.head.repo.id &&
    current.head.ref === original.head.ref &&
    current.head.sha === original.head.sha
  );
}

export async function cleanup(github, context) {
  const branch = "automation/format-pr-" + context.payload.pull_request.number;
  const { owner, repo } = context.repo;
  const { git, pulls } = github.rest;
  const { data: proposals } = await pulls.list({
    owner,
    repo,
    state: "all",
    head: owner + ":" + branch,
    base: context.payload.pull_request.head.ref,
  });
  const proposal = proposals.find(
    (pr) => pr.user?.login === "github-actions[bot]",
  );
  if (!proposal) {
    return;
  }
  if (proposal.state === "open") {
    await pulls.update({
      owner,
      repo,
      pull_number: proposal.number,
      state: "closed",
    });
  }
  try {
    const ref = "heads/" + branch;
    const { data: head } = await git.getRef({ owner, repo, ref });
    if (head.object.sha === proposal.head.sha) {
      await git.deleteRef({ owner, repo, ref });
    }
  } catch (error) {
    if (error.status !== 404) {
      throw error;
    }
  }
}
