---
title: "Bug Hunting with Crytic"
description: "Crytic, our Github app for discovering smart contract flaws, is kind of a big deal: It detects security issues without human intervention, providing continuous assurance while you work and securing your codebase before deployment. Crytic finds many bugs no other tools can detect, including some that are not widely known."
type: post
location: blockchain
alsoIn: [tools, vulnerabilities/disclosures]
authors: ["Josselin Feist"]
date: 2020-05-15
featured: false
---

[Crytic](https://crytic.io/), our Github app for discovering smart contract flaws, is kind of a big deal: It detects security issues without human intervention, providing continuous assurance while you work and securing your codebase before deployment.

Crytic finds many bugs no other tools can detect, including some that are not widely known. Right now, Crytic has 90+ detectors, and we’re continuously adding new checks and improving existing ones. It runs these bug and optimization detectors on every commit, and evaluates custom security properties that you add yourself too!

Today, we’re sharing twelve issues in major projects that were found solely by Crytic, including some of high severity.

Here are the issues we discovered. Read on for where we found them:

1.  Unused return value can allow free token minting
2.  registerVerificationKey always returns empty bytes
3.  MerkleTree.treeHeight and MerkleTree.zero can be constant
4.  Modifiers can return the default value
5.  Dangerous strict equality allows the contract to be trapped
6.  ABI encodePacked collision
7.  Missing inheritance is error-prone
8.  Msg.value is used two times in fundWithAward
9.  Reentrancy might lead to theft of tokens
10.  \[Pending acknowledgement\]
11.  \[Pending acknowledgement\]
12.  \[Pending acknowledgement\]

## Ernst & Young Nightfall

Crytic found three bugs in [E&Y’s Nightfall](https://github.com/EYBlockchain/nightfall/tree/c165d3f582d6692b1b59f601c1d15e5e216d75bb) project, including one critical vulnerability that could allow anyone to mint free tokens.

### Issue 1: Unused return value can allow minting free tokens

**Description**

`FTokenShield.mint` does not check the return value of `transferFrom`. If `FTokenShield` is used with a token that does not revert in case of incorrect transfers, and only returns false (e.g., [BAT](https://etherscan.io/token/0x0d8775f648430679a709e98d2b0cb6250d2887ef)), anyone can mint free commitments—and an attacker can mint tokens for free.

A similar issue with less impact occurs in `FTokenShield.burn`: here `fToken.transfer` is not checked.

**Recommendation**

Check the return value of `transferFrom` and `transfer.`

**Crytic report**

![Crytic report for Issue 1: Unused return value can allow minting free tokens](../../assets/posts/bug-hunting-with-crytic/25767c85d5cf81d64b5b6f91a8806390-hu-6309fd027cb366d1.webp)

### Issue 2: registerVerificationKey always returns empty bytes

**Description**

[`FTokenShield.registerVerificationKey`](http://ftokenshield.registerverificationkey/) and [`NFTokenShield.registerVerificationKey`](http://nftokenshield.registerverificationkey/) return an empty `bytes32`. It is unclear what the correct returned value should be. This might lead to unexpected behavior for third parties and contracts.

**Recommendation**

Consider either returning a value, or removing the return value from the signature.

**Crytic report**

![Crytic report for Issue 2: registerVerificationKey always returns empty bytes](../../assets/posts/bug-hunting-with-crytic/f65ca0af40c2dc8a68c69adaa836392a-hu-39213b4fa8f01b35.webp)

### Issue 3: MerkleTree.treeHeight and MerkleTree.zero can be constant

**Description**

[`treeHeight`](https://github.com/EYBlockchain/nightfall/blob/master/zkp/contracts/MerkleTree.sol#L50) and [`zero`](https://github.com/EYBlockchain/nightfall/blob/master/zkp/contracts/MerkleTree.sol#L62) can be declared constant in [MerkleTree.sol](https://github.com/EYBlockchain/nightfall/blob/master/zkp/contracts/MerkleTree.sol) to allow the compiler to optimize this code.

**Recommendation**

State variables that never change can be declared constant to save gas.

**Crytic report**

![Crytic report for Issue 3: MerkleTree.treeHeight and MerkleTree.zero can be constant](../../assets/posts/bug-hunting-with-crytic/887226812440be52d2247e6ddb27f819-hu-829b8fba6a577172.webp)

## DeFiStrategies

Crytic found one unusual issue in [DeFiStrategies](https://github.com/DeFiStrategies/SmartContracts/tree/2e8e08ad28362db24a1cc1d4c32eac37bfc13fed): The lack of placeholder execution in a modifier leads the caller function to return the default value. Additionally, Crytic found an issue related to strict equality on the return of a `balanceOf` call.

### Issue 4: Modifiers can return the default value

**Description**

The [`SuperSaverZap.onlyInEmergency()`](https://github.com/DeFiStrategies/SmartContracts/blob/master/SmartContracts/SuperSaverZap.sol#L37) and [`SuperSaverZap.stopInEmergency()`](https://github.com/DeFiStrategies/SmartContracts/blob/master/SmartContracts/SuperSaverZap.sol#L36) modifiers do not revert in case of invalid access. If a modifier does not execute or revert, the execution of the function will return the default value, which can be misleading for the caller.

**Recommendation**

Replace the `if()` condition by a `require` in both modifiers.

**Crytic report**

![Crytic report for Issue 4: Modifiers can return the default value](../../assets/posts/bug-hunting-with-crytic/41c9dc85462207fe9d5d3c90c080cfcb-hu-e97a06a01de70591.webp)

### Issue 5: Dangerous strict equality allows the contract to be trapped

**Description**

`ERC20toUniPoolZapV1_General.addLiquidity` [has strict equality on the `_UniSwapExchangeContractAddress` balance](https://github.com/DeFiStrategies/SmartContracts/blob/master/SmartContracts/ERC20toUniPoolZapV1_General.sol#L635). This behavior might allow an attacker to trap the contract by sending tokens to *\_UniSwapExchangeContractAddress*.

**Recommendation**

Change `==` to `<=` in the comparison.

**Crytic report**

![Crytic report for Issue 5: Dangerous strict equality allows the contract to be trapped](../../assets/posts/bug-hunting-with-crytic/5d08f2b8bcb2f6b1c5154b8a33fd3c48-hu-23f7e72d54229d7c.webp)

## DOSNetwork

Crytic found another issue that is not well known in [DOSNetwork](https://github.com/DOSNetwork/eth-contracts/tree/1398e47fb2e6451f17604b3835f58c79bdf1f51f): If `abi.encodedPacked` is called with multiple dynamic arguments, it can return the same value with different arguments.

### Issue 6: ABI encodePacked Collision

**Description**

DOSProxy uses the `encodePacked` Solidity function with two consecutive strings (`dataSource` and `selector`): [eth-contracts/contracts/DOSProxy.sol](https://github.com/DOSNetwork/eth-contracts/blob/1649d133306d6e972c42d096c868bbbc2a8981ff/contracts/DOSProxy.sol#L484-L485).

This schema is vulnerable to a collision, where two calls with a different `dataSource` and selector can result in the same `queryId` (see the [Solidity documentation](https://solidity.readthedocs.io/en/latest/abi-spec.html#non-standard-packed-mode) for more information).

**Recommendation**

Do not use more than one dynamic type in `encodePacked`, and consider hashing both `dataSource` and `selector` with `keccak256` first.

**Crytic Report**

![Crytic report for Issue 6: ABI encodePacked collision](../../assets/posts/bug-hunting-with-crytic/1c5c2ee01984256de96769b159ba84de-hu-87af6db8dc3aa875.webp)

## ethereum-oasis/Baseline

Crytic found an architectural issue in the [Baseline Protocol](https://github.com/ethereum-oasis/baseline/tree/70bdd782483d4ef9ff7cfaa334b83703fe0dda4e), among others: A contract implementing an interface did not inherit from it.

### Issue 7: Missing inheritance is error-prone

**Description**

[`Shield`](https://github.com/ethereum-oasis/baseline/blob/70bdd782483d4ef9ff7cfaa334b83703fe0dda4e/radish34/contracts/contracts/Shield.sol#L17) is an implementation of [`ERC1820ImplementerInterface`](https://github.com/ethereum-oasis/baseline/blob/master/radish34/contracts/contracts/ERC1820ImplementerInterface.sol#L4), but it does not inherit from the interface. This behavior is error-prone and might prevent the implementation or the interface from updating correctly.

**Recommendation**

Inherit `Shield` from `ERC1820ImplementerInterface`.

**Crytic report**

![Crytic report for Issue 7: Missing inheritance is error-prone](../../assets/posts/bug-hunting-with-crytic/6ceea141c8eb03be374dbafccb2832f9-hu-9cbd07e35cc8d132.webp)

## EthKids

Crytic found another unusual issue in [EthKids](https://github.com/EthKids/ethkids-contracts/tree/2e2c70bb30656d026ffece75e995d3a82afe88e1): `this.balance` includes the amount of the current transaction (`msg.value`), which might lead to incorrect value computation.

### Issue 8: Msg.value is used two times in fundWithAward

**Description**

The use of `this.balance` in [`fundWithAward`](https://github.com/EthKids/ethkids-contracts/blob/2e2c70bb30656d026ffece75e995d3a82afe88e1/contracts/BondingVault.sol#L64) does not account for the value already added by `msg.value`. As a result, the price computation is incorrect.

`fundWithAward` computes the token amount by calling `calculateReward` with `msg.value`:

```solidity
function fundWithAward(address payable _donor) public payable onlyWhitelisted {
   uint256 _tokenAmount = calculateReward(msg.value, _donor);
```

calculateReward calls calculatePurchaseReturn, where \_reserveBalance is this.balance and \_depositAmount is msg.value:

```solidity
  return bondingCurveFormula.calculatePurchaseReturn(_tokenSupply, _tokenBalance, address(this).balance, _ethAmount);
```

In calculatePurchaseReturnn, baseN is then computed by adding \_depositAmount (msg.value) to \_reserveAmount (this.balance):

```solidity
uint256 baseN = _depositAmount.add(_reserveBalance);
```

msg.value is already present in this.balance. For example, if this.balance is 10 ether before the transaction, and msg.value is 1 eth, this.balance will be 11 ether during the transaction). As a result, msg.value is used two times, and calculatePurchaseReturn is incorrectly computed.

**Recommendation**

Change the price computation so that \_reserveBalance does not include the amount sent in the transaction.

**Crytic report**

![Crytic report for Issue 8: Msg.value is used two times in fundWithAward](../../assets/posts/bug-hunting-with-crytic/aebbf364d33e9407a30476f0dab444ad-hu-4b2eff0dde42dd.webp)

## HQ20

Finally, Crytic found a well-known issue in [HQ20](https://github.com/HQ20/contracts/tree/a0dcfe25bbee81c0e99d2e49b6b802f9c48f82d1): reentrancy. This reentrancy is interesting as it occurs if the contract is used with a token with callback capabilities (such as ERC777). This is similar to the recent [uniswap](https://github.com/OpenZeppelin/exploit-uniswap#why-it-works) and lendf.me hacks.

### Issue 9: Reentrancy might lead to theft of tokens

**Description**

[`Classifieds`](https://github.com/HQ20/contracts/blob/a0dcfe25bbee81c0e99d2e49b6b802f9c48f82d1/contracts/classifieds/Classifieds.sol#L16) calls `transferFrom` on external tokens without following the check-effects-interaction pattern. This leads to reentrancy that can be exploited by an attacker if the destination token has a callback mechanism (e.g., an ERC777 token).

There are two methods with reentrancy issues:

-   [Classifieds.cancelTrade(uint256)](https://github.com/HQ20/contracts/blob/a0dcfe25bbee81c0e99d2e49b6b802f9c48f82d1/contracts/classifieds/Classifieds.sol#L108)
-   [Classifieds.executeTrade(uint256)](https://github.com/HQ20/contracts/blob/a0dcfe25bbee81c0e99d2e49b6b802f9c48f82d1/contracts/classifieds/Classifieds.sol#L89)

**Recommendation**

Follow the check-after-effect pattern.

**Crytic report**

![Crytic report for Issue 9: Reentrancy might lead to theft of tokens](../../assets/posts/bug-hunting-with-crytic/93ab52f65b360d0ef44a53e515e43c3b-hu-f70d0fb5622b3d8c.webp)

## Start using Crytic today

Crytic can save your codebase from critical flaws and help you design safer code. What’s not to like?

Sign up for [Crytic](https://crytic.io/) today. Got questions? Join [our Slack channel](https://empireslacking.herokuapp.com/) (#crytic) or follow [@CryticCi](https://twitter.com/cryticci) on Twitter.
