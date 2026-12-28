---
title: "Breaking Aave Upgradeability"
description: "On December 3rd, Aave deployed version 2 of their codebase. While we were not hired to look at the code, we briefly reviewed it the following day. We quickly discovered a vulnerability that affected versions 1 and 2 of the live contracts and reported the issue."
type: post
location: blockchain
alsoIn: [vulnerabilities/exploits, vulnerabilities/disclosures]
authors: ["Josselin Feist"]
date: 2020-12-16
image: ../../assets/og/breaking-aave-upgradeability.jpg
featured: false
---

On December 3rd, [Aave deployed version 2](https://medium.com/aave/the-aave-protocol-v2-f06f299cee04) of their codebase. While we were not hired to look at the code, we briefly reviewed it the following day. We quickly discovered a vulnerability that affected versions 1 and 2 of the live contracts and reported the issue. Within an hour of sending our analysis to Aave, their team mitigated the vulnerability in the deployed contracts. If exploited, the issue would have broken Aave, and impacted funds in external DeFi contracts.

[Five different security firms](https://github.com/aave/protocol-v2#audits) reviewed the Aave codebase, including some that used formal verification; however, this bug went unnoticed. This post describes the issue, how the bug escaped detection, and other lessons learned. We are also open-sourcing a new Slither detector that [identifies this vulnerability](https://github.com/crytic/slither/pull/725) to increase security in the larger Ethereum community.

## The vulnerability

Aave uses the *delegatecall* proxy pattern that we have [thoroughly discussed in past writeups on this blog](/blockchain/contract-upgrade-anti-patterns/). At a high-level, each component is split into two contracts: 1) A logic contract that holds the implementation and 2) a proxy that contains the data and uses delegatecall to interact with the logic contract. Users interact with the proxy while the code is executed on the logic contract. Here’s a simplified representation of the delegatecall proxy pattern:

![Simplified representation of the delegatecall proxy pattern](../../assets/posts/breaking-aave-upgradeability/320b6d22b90e2cdb7257862f28945a49-hu-4e99c65fb806a5cd.webp)

In Aave, *LendingPool* ([LendingPool.sol](https://github.com/aave/protocol-v2/blob/eea6d38f243b909fc3cf82a581c45b8bc3d2390e/contracts/protocol/lendingpool/LendingPool.sol#L46)) is an upgradeable component that uses a delegatecall proxy.

The vulnerability we discovered relies on two features in these contracts:

-   Functions on the logic contract can be called directly, *including initialization functions*
-   The lending pool has its own delegatecall capabilities

### Initializing upgradeable contracts

A limitation of this upgradeability pattern is that the proxy cannot rely on the logic contract’s constructor for initialization. Therefore, state variables and initial setup must be performed in public initialization functions that do not benefit from the constructor safeguards.

In *LendingPool*, the *initialize* function sets the provider address (*\_addressesProvider*):

```solidity
function initialize(ILendingPoolAddressesProvider provider) public initializer {
_addressesProvider = provider;
}
```

<p align="center"><a href="https://github.com/aave/protocol-v2/blob/eea6d38f243b909fc3cf82a581c45b8bc3d2390e/contracts/protocol/lendingpool/LendingPool.sol#L90-L92">LendingPool.sol#L90-L92</a></p>

The *initializer* modifier prevents *initialize* from being called multiple times. It requires that the following condition is true:

```solidity
require(
  initializing || isConstructor() || revision > lastInitializedRevision,
  'Contract instance has already been initialized'
);
```

<p align="center"><a href="https://github.com/aave/protocol-v2/blob/eea6d38f243b909fc3cf82a581c45b8bc3d2390e/contracts/protocol/libraries/aave-upgradeability/VersionedInitializable.sol#L32-L50">VersionedInitializable.sol#L32-L50</a></p>

Here:

1.  *initializing* allows multiple calls to the modifier within the same transaction (hence multiple initialize functions)
2.  *isConstructor()* is what the proxy needs to execute the code
3.  *revision > lastInitializedRevision* allows calling the initialization functions again when the contract is upgraded

While this works as expected through the proxy, 3 also allows anyone to call *initialize* directly on the logic contract itself. Once the logic contract is deployed:

-   *revision* will be 0x2 ([LendingPool.sol#L56](https://github.com/aave/protocol-v2/blob/eea6d38f243b909fc3cf82a581c45b8bc3d2390e/contracts/protocol/lendingpool/LendingPool.sol#L56))
-   *lastInitializedRevision* will be 0x0

The bug: Anyone can set *\_addressesProvider* on the *LendingPool* logic contract.

### Arbitrary delegatecall

*LendingPool.liquidationCall* delegatecalls directly to the addresses returned by *\_addressProvider*:

```solidity
address collateralManager = _addressesProvider.getLendingPoolCollateralManager();

  //solium-disable-next-line
  (bool success, bytes memory result) =
    collateralManager.delegatecall(
      abi.encodeWithSignature(
        'liquidationCall(address,address,address,uint256,bool)',
        collateralAsset,
        debtAsset,
        user,
        debtToCover,
        receiveAToken
      )
    );
```

<p align="center"><a href="https://github.com/aave/protocol-v2/blob/eea6d38f243b909fc3cf82a581c45b8bc3d2390e/contracts/protocol/lendingpool/LendingPool.sol#L424-L450">LendingPool.sol#L424-L450</a></p>

This lets anyone initiate the *LendingPool* logic contract, set a controlled addresses provider, and execute arbitrary code, including *selfdestruct*.

The exploit scenario: Anyone can destruct the lending pool logic contract. Here’s a simplified visual representation:

![Simplified visual representation of the exploit scenario](../../assets/posts/breaking-aave-upgradeability/006e671e9d265286bac2549890bcc82d-hu-50958f620cfd12a.webp)

### Lack-of-existence check

By itself, this issue is already severe since anyone can destruct the logic contract and prevent the proxy from executing the lending pool code (pour one out for [Parity](https://github.com/openethereum/parity-ethereum/issues/6995)).

However, the severity of this issue is amplified by the use of OpenZeppelin for the proxy contract. Our [2018 blogpost](/blockchain/contract-upgrade-anti-patterns/) highlighted that a delegatecall to a contract without code would return success without executing any code. Despite our initial warning, OpenZeppelin did not fix the fallback function in their proxy contract:

```solidity
function _delegate(address implementation) internal {
     //solium-disable-next-line
     assembly {
         // Copy msg.data. We take full control of memory in this inline assembly
         // block because it will not return to Solidity code. We overwrite the
         // Solidity scratch pad at memory position 0.
         calldatacopy(0, 0, calldatasize)

         // Call the implementation.
         // out and outsize are 0 because we don't know the size yet.
         let result := delegatecall(gas, implementation, 0, calldatasize, 0, 0)
```

<p align="center"><a href="https://github.com/aave/aave-protocol/blob/e8d020e9752fbd4807a3b55f9cf98a88dcfb674d/contracts/libraries/openzeppelin-upgradeability/Proxy.sol#L30-L54">Proxy.sol#L30-L54</a></p>

If the proxy delegatecalls to a destroyed lending pool logic contract, the proxy will return success, while no code was executed.

This exploit would not be persistent since Aave can update the proxy to point to another logic contract. But in the timeframe where the issue could be exploited, any third-party contracts calling the lending pool would act as if some code was executed when it was not. This would break the underlying logic of many external contracts.

## Affected contracts

-   **All ATokens** (Aave tokens): *AToken.redeem* calls *pool.redeemUnderlying* ([AToken.sol#L255-L260](https://github.com/aave/aave-protocol/blob/e8d020e9752fbd4807a3b55f9cf98a88dcfb674d/contracts/tokenization/AToken.sol#L255-L260)). As the call does nothing, the users would burn their *ATokens* without receiving back their underlying tokens.
-   **WETHGateway** ([WETHGateway.sol#L103-L111](https://github.com/aave/protocol-v2/blob/dbd77ad9312f607b420da746c2cb7385d734b015/contracts/misc/WETHGateway.sol#L103-L111)): Deposits would be stored in the gateway, allowing anyone to steal the deposited assets.
-   Any codebase based on Aave’s **Credit Delegation v2** ([MyV2CreditDelegation.sol](https://github.com/aave/code-examples-protocol/blob/main/V2/Credit%20Delegation/MyV2CreditDelegation.sol))

If the issue we discovered were exploited, many contracts outside of Aave would have been affected in various ways. Determining a complete list is difficult, and we did not attempt to do so. This incident highlights the underlying risks of DeFi composability. Here are a few that we found:

-   **DefiSaver v1** ([AaveSaverProxy.sol](https://github.com/DecenterApps/defisaver-contracts/blob/master/contracts/aave/saver/AaveSaverProxy.sol))
-   **DefiSaver v2** ([AaveSaverProxyV2.sol](https://github.com/DecenterApps/defisaver-contracts/blob/master/contracts/aaveV2/saver/AaveSaverProxyV2.sol))
-   **PieDao – pie oven** ([InterestingRecipe.sol#L66](https://github.com/pie-dao/pie-oven/blob/983aeb26e7f1804ff3fc3d3cfbe5f42aeb8e1ca6/contracts/recipes/recipes/InterestingRecipe.sol#L66))

## Fixes and recommendations

Luckily, no one abused this issue before we reported it. Aave called the *initialize* functions on both versions of the lending pool and thus secured the contracts:

-   LendingPool V1: [0x017788dded30fdd859d295b90d4e41a19393f423](https://etherscan.io/address/0x017788dded30fdd859d295b90d4e41a19393f423)
    -   Fixed: [Dec-04-2020 07:34:26 PM +UTC](https://etherscan.io/tx/0x98089120cd9b1a83a8c5233f6773ff9c12b7451a12532b7ef103d0a85419aa4e)
-   LendingPool V2: [0x987115c38fd9fd2aa2c6f1718451d167c13a3186](https://etherscan.io/address/0x987115c38fd9fd2aa2c6f1718451d167c13a3186)
    -   Fixed: [Dec-04-2020 07:53:00 PM +UTC](https://etherscan.io/tx/0x5e7b4c263d3f764583bd9fbd39bd7276295f033bf42bbcd97bc0e4d8f7d22ed2)

Long term, contract owners should:

-   Add a constructor in all logic contracts to disable the initialize function
-   Check for the existence of a contract in the delegatecall proxy fallback function
-   Carefully review delegatecall [pitfalls](/blockchain/contract-upgrade-anti-patterns/) and use [slither-check-upgradeability](https://github.com/crytic/slither/wiki/Upgradeability-Checks)

## Formally verified contracts are not bulletproof

Aave’s codebase is “formally verified.” A trend in the blockchain space is to think that safety properties are the holy grail of security. Users might try to rank the safety of various contracts based on the presence or absence of such properties. We believe this is dangerous and can lead to a false sense of security.

The Aave [formal verification report](https://github.com/aave/protocol-v2/blob/master/audits/Certora-FV-aave-v2-03-12-2020.pdf) lists properties on the LendingPool view functions (e.g., they don’t have side effects) and the pool operations (e.g., the operations return true when successful and do not revert). For example, one of the verified properties is:

![One of the verified properties from the Aave formal verification report](../../assets/posts/breaking-aave-upgradeability/142903812d42c2d70b9fe3af15a21f62-hu-e2092ef5d4842f05.webp)

Yet this property can be broken if the logic contract is destroyed. So how could this have been verified? While we don’t have access to the theorem prover nor the setup used, likely, the proofs don’t account for upgradeability, or the prover does not support complex contract interactions.

This is common for code verification. You can prove behaviors in a targeted component with assumptions about the overall behavior. But proving properties in a multi-contract setup is challenging and time-consuming, so a tradeoff must be made.

Formal techniques are great, but users must be aware that they cover small areas and might miss attack vectors. On the other hand, automated tools and human review can help the developers reach higher overall confidence in the codebase with fewer resources. Understanding the benefits and limits of each solution is crucial for developers and users. The current issue is a good example. Slither can find this issue in a few seconds, an expert with training may quickly point it out, but it would take substantial effort to detect with safety properties.

## Conclusion

Aave reacted positively and quickly fixed the bug once they were aware of the issue. Crisis averted. But other victims of [recent hacks](https://twitter.com/ICO_Analytics/status/1328288798007058434) were not as fortunate. Before deploying code and exposing it to an adversarial environment, we recommend that developers:

-   Review our checklists and training from [building-secure-contracts](https://github.com/crytic/building-secure-contracts)
-   Add [Slither](https://github.com/crytic/slither) to your continuous integration pipeline and investigate all of its reports
-   Give security firms appropriate time to review your system
-   Be careful with upgradeability. At a minimum, review [Contract upgrade anti-patterns](/blockchain/contract-upgrade-anti-patterns/), [How contract migration works](/blockchain/how-contract-migration-works/), and [Upgradeability with OpenZeppelin](https://docs.openzeppelin.com/learn/deploying-and-interacting).

We hope to prevent similar mistakes by sharing this post and the associated [Slither detector](https://github.com/crytic/slither/pull/725) for this issue. However, security is a never-ending process, and developers should [contact us](https://www.trailofbits.com/contact/) for security reviews before launching their projects.
