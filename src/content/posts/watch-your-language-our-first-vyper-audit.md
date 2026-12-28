---
title: "Watch Your Language: Our First Vyper Audit"
description: "A lot of companies are working on Ethereum smart contracts, yet writing secure contracts remains a difficult task. You still have to avoid common pitfalls, compiler issues, and constantly check your code for recently discovered risks. A recurrent source of vulnerabilities comes from the early state of the programming languages available."
type: post
location: blockchain
alsoIn: [tools, fuzzing-testing/fuzzing, program-analysis/symbolic-execution]
authors: ["Josselin Feist"]
date: 2019-10-24
image: ../../assets/og/watch-your-language-our-first-vyper-audit.png
featured: false
---

A lot of companies are working on Ethereum smart contracts, yet writing secure contracts remains a difficult task. You still have to avoid [common pitfalls](https://github.com/crytic/not-so-smart-contracts), [compiler issues](https://solidity.readthedocs.io/en/v0.5.12/bugs.html), and constantly [check your code](/blockchain/use-our-suite-of-ethereum-security-tools/) for recently discovered risks. A recurrent source of vulnerabilities comes from the early state of the programming languages available. Most developers are using Solidity, which is infamous for its [numerous unsafe behaviors](https://www.youtube.com/watch?v=JaUIxMJAOsA). Now [Vyper](https://github.com/ethereum/vyper/), a Python-like language, aims to provide a safer language. And since community interest in Vyper is growing, we had to review Vyper contracts on a recent audit with [Computable](https://www.computable.io/).

**Overall, Vyper is a promising language that:**

-   Includes built-in security checks,
-   Increases code readability, and
-   Makes code review simpler.

However, Vyper’s age is showing; our review confirmed that this young language will benefit from more testing and tools. For instance, we found a [bug in the compiler](https://github.com/ethereum/vyper/pull/1530), which indicates a lack of in-depth testing. Also, Vyper does not yet benefit from the third-party tool integrations that Solidity does, but we’re on the case: We recently added Vyper support to [crytic-compile](https://github.com/crytic/crytic-compile), allowing [Manticore](https://github.com/trailofbits/manticore) and [Echidna](https://github.com/crytic/echidna) to work on the Vyper contracts, and the [Slither](https://github.com/crytic/slither) integration is in progress. For now, you can check out the details of our Vyper audit and our recommendations below.

## The Good

### Integer checks are built-in

Vyper comes with built-in integer overflow checks, and will revert if one is detected. Since integer overflows are frequently at the root of vulnerabilities, overflow protection by default is definitely a good step towards safer contracts. And with this protection, you don’t need to use libraries like [`SafeMath`](https://github.com/OpenZeppelin/openzeppelin-contracts/blob/master/contracts/math/SafeMath.sol) anymore.

The main caveat here, though, is the higher gas cost. For example, the compiler will add two SLOAD for the following code:

![Vyper code defining a public counter variable and an increase() function that increments it](../../assets/posts/watch-your-language-our-first-vyper-audit/328c5f6ce3cfabf14463be2f71c9773f-hu-3d02679f223b6d80.webp)

*Figure 1: Integer overflow check.*

![Control flow graph showing the SLOAD instructions added for the increase() function’s overflow check](../../assets/posts/watch-your-language-our-first-vyper-audit/bfbcebc32c43c0e18521a6969a83d1cc-hu-e5ff10c32c877ee8.webp)

*Figure 2: evm\_cfg\_builder result for the Figure 1 example.*

Nevertheless, overflow protection by default is still the best strategy. In the future, Vyper could reduce the gas cost through optimizations (e.g., removing two SLOADs from the example above), or by adding unsafe types in the language for developers with specific needs.

### Unsafe functionality is restricted

Vyper comes with a lot of restrictions compared to Solidity, including:

-   No inheritance
-   No recursive code
-   No infinite length loop
-   No dynamically sized array
-   No assembly code
-   Inability to import logic from another file
-   Inability to create one contract from another

Although these restrictions might seem excessive, most contracts can be implemented while still following these rules.

Solidity allows multiple inheritance, which is frequently overused by developers. We saw many codebases with an overly complex inheritance graph, which made the code review much harder than it should be. In fact, contracts are so difficult to track with multiple inheritance, we had to build a dedicated printer to output the [inheritance graph](https://github.com/crytic/slither/wiki/Printer-documentation#inheritance-graph) in Slither. Preventing multiple inheritance will force developers to create better designs.

Solidity also allows assembly code, which is frequently used to compensate for inadequate compiler optimizations. When it’s impossible to write these optimizations at the developer level, there’s more pressure on the Vyper compiler team to write good compiler optimizations. This is not a bad thing—optimization should rely on the compiler, not the developers.

Overall, one-third of Slither’s detectors are not needed when using Vyper, thanks to Vyper’s many language restrictions. Vyper-specific detectors can be written, but the simplicity of the language tends to make it safer than Solidity by design.

## The Not-So-Good

### Vyper has not been tested or reviewed enough

[Vyper’s](https://github.com/ethereum/vyper/) Readme warns its users:

![Warning box reading “Vyper is beta software, use with care”](../../assets/posts/watch-your-language-our-first-vyper-audit/a962a3f510e847c561b57a8668530a27-hu-253b1d303b360e6c.webp)

As a result, the compiler is likely to have bugs, and the language’s syntax and semantics might change. Vyper’s users must be careful, follow its development closely, and review the generated EVM bytecode.

For example, until [`0.1.0b12`](https://github.com/ethereum/vyper/releases/tag/v0.1.0-beta.12), public functions were callable from the contract itself, which created a security risk due to the way Vyper handles [`msg.sender` and `msg.value`.](https://vyper.readthedocs.io/en/latest/constants-and-vars.html#environment-variables) Since `0.1.0b12`, all public functions are the equivalent of external functions in Solidity, removing the risk of this vulnerability.

The compiler bug we found shows that the compiler would benefit from more testing (see details below). It would not be a surprise to see previous `solc` bugs present in Vyper. For example, the following bugs were either recently fixed or are still present:

-   [Lack of overflow checking for unary operations](https://github.com/ethereum/vyper/issues/1636)
-   [Lack of type checking on events](https://github.com/ethereum/vyper/issues/1529)
-   [Incorrect zero-padding when returning small arrays](https://github.com/ethereum/vyper/issues/1563)

### Some restrictions are cumbersome

While many of Vyper’s restrictions are good steps toward safer code, some may create problems.

For instance, the total absence of inheritance makes it more difficult to test the code. The creation of mock contracts, or the addition of properties for testing with [Echidna](https://github.com/crytic/echidna), require copying and pasting the code—an error-prone process. Although multiple inheritance is frequently abused by developers, it won’t hurt to allow simple inheritance to facilitate testing.

Like the lack of inheritance, the absence of contract creation is also inconvenient— it increases the complexity of mock contracts, unit tests, and automated testing.

Finally, each contract has to be written in a separate file and import has a partial support. If contract A calls contract B, A needs to know B’s interface. It is then the developer’s responsibility to [copy and paste](https://vyper.readthedocs.io/en/v0.1.0-beta.10/structure-of-a-contract.html?highlight=interface#extracting-interfaces) the latest interface version. If B is updated, but its interface in A is not, A will be buggy and error-prone in handling the contract’s dependencies. To prevent these types of vulnerabilities, we built [`slither-dependencies`](https://github.com/crytic/slither/pull/300), a tool that will check the correct interfaces in the codebase.

## Our Solutions

### Compiler bug: Function collision

Vyper follows the function dispatcher standard used by Solidity: To call a function, the first four bytes of the `keccack` of the function signature will be used as an identifier. A so-called dispatcher takes care to match the identifier with the correct code to execute. In Figure 3, the dispatcher checks for two different function id:

-   `0x0e8927fbc (pushed at 0x94): increase()`
-   `0x61bc221a (pushed at 0xcb): counter()`

![Disassembly of the function dispatcher showing the increase() and counter() function ID checks](../../assets/posts/watch-your-language-our-first-vyper-audit/1e7a63861157459ddbe80a9dbee0f4d8-hu-1ae799306f618466.webp)

*Figure 3: Dispatcher of the example in Figure 1.*

This strategy has a shortcoming: Four bytes is small, and collisions are possible. For example, both `gsf()` and `tgeo(`) will lead to an id of `0x67e43e43`. Figure 4 shows the dispatcher generated with `vyper 0.1.0b10:`

![Disassembly showing two function ID checks colliding on the same value 0x67e43e43](../../assets/posts/watch-your-language-our-first-vyper-audit/f3f5ab511d4139dddeca65a793b7948f-hu-6af08a9c7ec32863.webp)

*Figure 4: Function id collision.*

As a result, calling `tgeo()` will execute `gsf()` code, and `tgeo()` will never be executable. This issue creates the perfect conditions for backdoored contracts. We reported this bug to the Vyper team and it was fixed [in July](https://github.com/ethereum/vyper/pull/1530). Their initial fix did not consider the corner case of a [collision with the fallback function](https://github.com/ethereum/vyper/issues/1603), but this is also properly fixed now.

Finally, we implemented a [detector in Slither](https://github.com/crytic/slither/pull/300) that will catch this bug. Use Slither if you are concerned about interacting with Vyper contracts.

### Crytic tools integration

Vyper is now natively supported by most of our tools (including [Manticore](https://github.com/trailofbits/manticore), [Echidna](https://github.com/crytic/echidna) and [`evm-cfg-builder`](https://github.com/crytic/evm_cfg_builder)) as of [crytic-compile 0.1.3](https://github.com/crytic/crytic-compile/releases/tag/0.1.3).

#### Manticore

[Manticore](https://github.com/trailofbits/manticore) is a symbolic execution framework that lets you prove assertions in your code. It works at the EVM level, which is necessary to avoid potential compiler bugs. For example, the following token has a bug that will give free tokens to anyone requesting fewer than 10 tokens:

![Vyper source code for a buy() function containing a bug that gives free tokens](../../assets/posts/watch-your-language-our-first-vyper-audit/a216df8231a11db090abd1c75fce7b27-hu-91c087349fbeb740.webp)

*Figure 5: Vyper buggy token.*

The following Manticore script will detect this issue:

![Python script using ManticoreEVM to find the buy() function bug](../../assets/posts/watch-your-language-our-first-vyper-audit/80a8cae65503806cc568911db1bfe18d-hu-4ee55b46a1f8757d.webp)

*Figure 6: Manticore example working with Vyper.*

The script will generate a transaction showing inputs leading to the bug:

```text
Function call:
buy(1) -> STOP (*)
```

Developers can then integrate the script to their CI to detect the bug, and prove its absence once it has been fixed.

Check out [Computable Manticore scripts](https://github.com/computablelabs/manticore-tests) for more examples.

#### Echidna

[Echidna](https://github.com/crytic/echidna) is a property-testing fuzzer: It tries different combinations of inputs until it succeeds in breaking a given property. Like Manticore, it works at the EVM level. In the following example, Echidna tries a combination of calls until the `echidna_test` function returns false:

![Vyper contract with stage\_one, stage\_two, and echidna\_test property functions](../../assets/posts/watch-your-language-our-first-vyper-audit/f78cd29bf5a45c5c3a195459d6dea485-hu-f80d499d240a83b2.webp)

*Figure 7: Echidna example.*

When running Echidna on the example in Figure 7, the result is:

![Terminal output of echidna-test showing the call sequence that breaks the property](../../assets/posts/watch-your-language-our-first-vyper-audit/b0e93ea019355b03db607d1d6a38a8e1-hu-ad55fb2c4f3f43c4.webp)

*Figure 8: Echidna running on Vyper code.*

Similar to Manticore, Echidna can be integrated with CI to detect bugs during development. Keep an eye on [crytic.io](https://crytic.io/) for an easy solution for using Echidna.

#### Slither

We are working to support Vyper in our [static analyzer](https://github.com/crytic/slither/pull/300). Slither is already capable of:

1.  Detecting if code is vulnerable to the collision id compiler bug we discovered.
2.  Detecting if there is an incorrect external [contract definition](https://vyper.readthedocs.io/en/v0.1.0-beta.10/structure-of-a-contract.html#extracting-interfaces) (via `slither-dependencies`).

Once the Vyper support is complete, Vyper contracts will benefit from our intermediate representation ([SlithIR](https://github.com/crytic/slither/wiki/SlithIR)), and have access to all the vulnerability detectors and code analyses already present in our framework.

## Conclusion

Vyper is a good step towards a better smart contract language. We loved its simplicity and its focus on security. However, the language is a bit too young to recommend for production. If you want to use Vyper, we highly recommend using Manticore and Echidna to check the EVM code, and to follow along Slither’s development.

**Already loving Vyper and want to secure your code? [Contact us!](https://www.trailofbits.com/contact/)**
