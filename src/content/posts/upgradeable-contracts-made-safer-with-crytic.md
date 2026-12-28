---
title: "Upgradeable contracts made safer with Crytic"
description: "Upgradeable contracts are not as safe as you think. Architectures for upgradeability can be flawed, locking contracts, losing data, or sabotaging your ability to recover from an incident. Every contract upgrade must be carefully reviewed to avoid catastrophic mistakes. The most common delegatecall proxy comes with drawbacks that we’ve catalogued before."
type: post
location: blockchain
alsoIn: [tools]
authors: ["Josselin Feist"]
date: 2020-06-12
image: ../../assets/og/upgradeable-contracts-made-safer-with-crytic.png
featured: false
---

Upgradeable contracts are not as safe as you think. Architectures for upgradeability can be flawed, locking contracts, losing data, or sabotaging your ability to recover from an incident. Every contract upgrade must be carefully reviewed to avoid catastrophic mistakes. The most common `delegatecall` proxy comes with [drawbacks](/blockchain/contract-upgrade-anti-patterns/) that we’ve catalogued before.

[Crytic](https://crytic.io) now includes a comprehensive suite of 17 upgradeability checks to help you avoid these pitfalls.

## The how-to

Reviewing upgradeable contracts is a complex low-level task that requires investigating the storage layout and organization of functions in memory. We created a sample token that supports upgradeability to help walk through the steps in [crytic/upgradeability-demo](https://github.com/crytic/upgradeability-demo/tree/master/contracts). This simple demo repository includes:

-   [`MyToken`](https://github.com/crytic/upgradeability-demo/blob/master/contracts/MyToken.sol), our initial implementation of a simple token
-   [`Proxy`](https://github.com/crytic/upgradeability-demo/blob/master/contracts/Proxy.sol), our proxy

Any call to `Proxy` will use a `delegatecall` on `MyToken` to execute its logic, while the storage variables will be held on `Proxy`. This is a standard setup for most upgradeable contracts.

Consider these two contracts are already deployed on mainnet. However, the code for MyToken has become stale and you need to change its features. It’s time for MyTokenV2! The code for MyTokenV2 is similar to MyToken, with the exception of removing the `init()` function and its associated state variable.

Let’s use Crytic to ensure that deploying [`MyTokenV2`](https://github.com/crytic/upgradeability-demo/blob/master/contracts/MyTokenV2.sol) does not introduce new security risks.

## Configuration

First, tell Crytic about your upgradeable contracts. Go to your Crytic settings and find this panel:

![Crytic upgradeability configuration panel showing fields for the upgraded contract, proxy, and new version](../../assets/posts/upgradeable-contracts-made-safer-with-crytic/a113be344e0330c79367061c7c10f87d-hu-48591b5ff3508dbf.webp)

Here you can configure:

1.  The contract being upgraded
2.  The proxy used
3.  The new version of the contract

Note: (1) and (2) are optional; Crytic will run as many checks as are appropriate.

For example, if you only have the upgradeable contract, and no proxy or new version, Crytic can already look for flaws in the initialization schema. If you have the upgradeable contract and the proxy, but no new version, Crytic can look for function collisions between the implementation and the proxy. If you have multiple upgradeable contracts, or multiple proxies, you can then configure any combination that fits your setup.

Back to MyToken, we have these three contracts:

![Crytic configuration showing MyToken, Proxy, and MyTokenV2 set up for upgradeability checks](../../assets/posts/upgradeable-contracts-made-safer-with-crytic/431b6bff4bac6e461c55845286c5f2b5-hu-e3129702ba28a2ae.webp)

Once we configure Crytic, the upgradeability checks will run on every commit and pull request, similar to security checks and unit tests:

![Crytic upgradeability checks running alongside other checks on a pull request](../../assets/posts/upgradeable-contracts-made-safer-with-crytic/e994820cb43460ef5d3fae09c32244df-hu-67062a42127a18ae.webp)

## Crytic’s Findings

Occasionally, Crytic will find serious errors in your upgradeability code (oh no!). We built one such issue into our demo. Here’s what it looks like when Crytic discovers a security issue:

![Crytic reporting a storage layout security issue in the upgradeability checks](../../assets/posts/upgradeable-contracts-made-safer-with-crytic/091308dafa4448b460601201f63e6106-hu-2b54576208d9a174.webp)

The `was_init` storage variable was removed, so balances has a different storage offset in `MyToken` and `MyTokenV2`, breaking [the storage layout of the contract](/blockchain/contract-upgrade-anti-patterns/).

This is a common mistake that can be particularly difficult to find by hand in complex codebases with many contracts and inheritances—but Crytic will catch the issue for you!

## What else can Crytic find?

Crytic will review (depending on your configuration):

-   Storage layout consistency between the upgrades and the proxy
-   Function collisions between the proxy and the implementation
-   Correct initialization schema
-   Best practices for variable usage

Here’s the detailed list of checks:

| Num | What it Detects | Impact | Proxy needed | New version needed |
| --- | --- | --- | --- | --- |
| 1 | [Variables that should not be constant](https://github.com/crytic/slither/wiki/Upgradeability-Checks#variables-that-should-not-be-constant) | High |  | X |
| 2 | [Function ID collision](https://github.com/crytic/slither/wiki/Upgradeability-Checks#functions-ids-collisions) | High | X |  |
| 3 | [Function shadowing](https://github.com/crytic/slither/wiki/Upgradeability-Checks#functions-shadowing) | High | X |  |
| 4 | [Missing call to init function](https://github.com/crytic/slither/wiki/Upgradeability-Checks#initialize-functions-are-not-called) | High |  |  |
| 5 | [initializer() is not called](https://github.com/crytic/slither/wiki/Upgradeability-Checks#initializer-is-not-called) | High |  |  |
| 6 | [Init function called multiple times](https://github.com/crytic/slither/wiki/Upgradeability-Checks#initialize-functions-are-called-multiple-times) | High |  |  |
| 7 | [Incorrect vars order in v2](https://github.com/crytic/slither/wiki/Upgradeability-Checks#incorrect-variables-with-the-v2) | High |  | X |
| 8 | [Incorrect vars order in the proxy](https://github.com/crytic/slither/wiki/Upgradeability-Checks#incorrect-variables-with-the-proxy) | High | X |  |
| 9 | [State variables with an initial value](https://github.com/crytic/slither/wiki/Upgradeability-Checks#state-variable-initialized) | High |  |  |
| 10 | [Variables that should be constant](https://github.com/crytic/slither/wiki/Upgradeability-Checks#variables-that-should-be-constant) | High |  | X |
| 11 | [Extra vars in the proxy](https://github.com/crytic/slither/wiki/Upgradeability-Checks#extra-variables-in-the-proxy) | Medium | X |  |
| 12 | [Variable missing in the v2](https://github.com/crytic/slither/wiki/Upgradeability-Checks#missing-variables) | Medium |  | X |
| 13 | [Extra vars in the v2](https://github.com/crytic/slither/wiki/Upgradeability-Checks#extra-variables-in-the-v2) | Informational |  | X |
| 14 | [Initializable is not inherited](https://github.com/crytic/slither/wiki/Upgradeability-Checks#initializable-is-not-inherited) | Informational |  |  |
| 15 | [Initializable is missing](https://github.com/crytic/slither/wiki/Upgradeability-Checks#initializable-is-missing) | Informational |  |  |
| 16 | [Initialize function that must be called](https://github.com/crytic/slither/wiki/Upgradeability-Checks#initialize-function) | Informational |  |  |
| 17 | [initializer() is missing](https://github.com/crytic/slither/wiki/Upgradeability-Checks#initializer-is-missing) | Informational |  |  |

## Check your contracts with Crytic

In addition to finding [90+ vulnerabilities](/blockchain/bug-hunting-with-crytic/), [Crytic](https://crytic.io/) can now detect flaws in your upgradeability code. It is the only platform that can protect your codebase in depth for so many issues. If you want to avoid catastrophic mistakes, use [Crytic](https://crytic.io/) before deploying any upgradeable contract.

Got questions? Join [our Slack channel](https://empireslacking.herokuapp.com/) (#crytic) or follow [@CryticCI](https://twitter.com/cryticci) on Twitter.
