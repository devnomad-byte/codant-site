---
layout: home
title: Codant documentation
hero:
  name: Codant
  text: From your first task to your own integration
  tagline: Submit a task in your terminal, see how agents collaborate through pheromone signals, and connect your own local tools to the Codant daemon.
  image:
    src: /codant-mascot.jpg
    alt: The Codant mascot, a red and orange ant holding a code placard
  actions:
    - theme: brand
      text: Quickstart
      link: /en/guide/quickstart
    - theme: alt
      text: Observe tasks with Node.js
      link: /en/integration/observer
features:
  - title: Meet Codant
    details: Find out which coding tasks suit the swarm, how its five castes divide the work, and what the daemon does.
    link: /en/guide/overview
  - title: Follow a hunt from request to delivery
    details: Run a hunt in a sample project. Follow its task ID to inspect the candidate diff, validation, and workspace changes.
    link: /en/guide/hunt-walkthrough
  - title: Detailed design and innovations
    details: Follow one change through dispatch, parallel execution, validation, and recovery, with source links at each step.
    link: /en/architecture/design
  - title: Connect VS Code
    details: Build the experimental extension from source and learn about the IDE bridge, workspace trust, and session capabilities.
    link: /en/integration/vscode
  - title: Read the protocol
    details: Initialize a JSON-RPC connection, negotiate capabilities, look up tasks, and subscribe to events.
    link: /en/reference/initialize
  - title: Read the Codant source
    details: Trace a hunt from the command line through the daemon, scheduler, and delivery records, then find the terminal, VS Code, and test entry points.
    link: /en/project/source-code
---
