---
title: "Crytic: Continuous Assurance for Smart Contracts"
description: "Note: This blog has been reposted from Truffle Suite’s blog. We are proud to announce our new smart contract security product: https://crytic.io/. Crytic provides continuous assurance for smart contracts. The platform reports build status on every commit and runs a suite of security analyses for immediate feedback. The beta will be open soon."
type: news
location: company
alsoIn: [blockchain]
authors: ["Josselin Feist"]
date: 2019-08-02
featured: false
---

*Note: This blog has been reposted from [Truffle Suite’s blog](https://www.trufflesuite.com/blog/crytic-continuous-assurance-for-smart-contracts).*

We are proud to announce our new smart contract security product: [https://crytic.io/](https://crytic.io/). Crytic provides continuous assurance for smart contracts. The platform reports build status on every commit and runs a suite of security analyses for immediate feedback.

The beta will be open soon. Follow us [on twitter](https://twitter.com/CryticCI) to be notified and benefit from the service as soon as possible! The first three months are free.

## How Crytic will secure your smart contracts

Once connected to your GitHub repository, Crytic will continuously:

-   Run our static analyzer [Slither](https://github.com/crytic/slither/), which detects the most common smart contracts vulnerabilities and will save you from critical mistakes.
-   Run your Truffle tests to ensure that no functional bugs are added while developing your project.

Slither will analyze your codebase for more than 60 security flaws, including reentrancy, integer overflows, race conditions, and many others. Half of these flaw-detectors are private and were not available to the public. They can detect flaws for which public knowledge is limited and that no other tool can find. The recent [GridLock bug](/blockchain/avoiding-smart-contract-gridlock-with-slither/) would have been detected ahead of time using Crytic!

We built this platform for developers, so we integrated it with GitHub. It will watch every commit and branch to ensure that bugs are not added during development. In addition, Crytic will run the checks on every PR to facilitate your code review.

For every security issue found, Crytic will:

-   Show you a detailed report on the bug, including source-code highlighting.
-   Allow you to create a GitHub issue to keep track of the fixes easily.
-   Let you triage the results, so you can decide what needs to be fixed.

## Quick Walkthrough

Adding Crytic to your system is straightforward: you just need to connect to your GitHub repository. We have first-class support for Truffle; it works out of the box! We also support most of the other smart contract platforms, including Embark, Dapp, and Etherlime. After adding your repository, the dashboard (Figure 1) will show you a summary of the project, like this [crytic-demo](https://github.com/crytic/crytic-demo):

![The Crytic Dashboard](../../assets/posts/crytic-continuous-assurance-for-smart-contracts/915310ea9253335eddeb38dd8a500b68-hu-386cb5b84d639a0d.webp)

*Figure 1: The Crytic Dashboard*

From now on, you will benefit from continuous security analyses.

### Issue reports

Finding an issue is only the first part. Crytic will provide you with detailed information you need about the bug to fix it:

![Reports provide detailed information needed to understand and fix issues](../../assets/posts/crytic-continuous-assurance-for-smart-contracts/501480f2cb50dc6ca6c730ecb577aef7-hu-abf007e260bc01dd.webp)

*Figure 2: Reports provide detailed information needed to understand and fix issues*

A careful reader will notice the vulnerability here: `function constuctor` creates a public function (with a typo!) that is callable by anyone instead of being run only at initialization. Crytic will detect these types of critical mistakes instantaneously.

### Triaging issues

Once a bug has been found, the user can decide to:

-   create a GitHub issue, to easily keep track of the fix, or
-   discard the issue.

![Crytic easily creates GitHub issues for selected reports](../../assets/posts/crytic-continuous-assurance-for-smart-contracts/099eb0fa584341157b554b26c8a0bd2c-hu-104d512e82015ae7.webp)

*Figure 3: Crytic easily creates GitHub issues for selected reports*

Crytic follows the modifications to your code and reports only new bugs that are introduced. Each new PR will be analyzed automatically:

![Crytic is fully integrated with GitHub Pull Requests](../../assets/posts/crytic-continuous-assurance-for-smart-contracts/ceaa2c4497f47d5f9777c4bb703f1448-hu-21c0216cabf42648.webp)

*Figure 4: Crytic is fully integrated with GitHub Pull Requests*

## What’s next for Crytic

We are constantly improving Crytic. Expect to see new bug detectors and new features in the future. We are planning to add:

-   [Echidna](https://github.com/crytic/echidna) and [Manticore](https://github.com/trailofbits/manticore) integration: to ensure your code is checked for custom security properties.
-   Automatic bug repair: Crytic will propose patches to fix the issues it finds.
-   [Slither printer integration](https://github.com/crytic/slither/wiki/Printer-documentation): to help visualize the underlying details of your code.
-   Delegatecall proxy [checker](https://github.com/crytic/slither/wiki/Upgradeability-Checks): to prevent you from making critical—and all too common—mistakes in your [upgradeability process](/blockchain/contract-upgrade-anti-patterns/).

Questions? Bring them to TruffleCon, and pose them to us at our booth or at our Friday workshop [on automated vulnerability detection tools](https://trufflecon2019.sched.com/event/RFQL/how-to-build-secure-smart-contracts-a-deep-dive-into-automated-tools?iframe=no&w=100%25&sidebar=yes&bg=no)!

Whether or not you can make it to TruffleCon, join our [slack channel](https://empireslacking.herokuapp.com/) (#crytic) for support, and watch [@CryticCI](https://twitter.com/CryticCI) to find out as soon as our beta is open.
