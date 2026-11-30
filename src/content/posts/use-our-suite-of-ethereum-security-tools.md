---
title: "Use our suite of Ethereum security tools"
description: "Two years ago, when we began taking on blockchain security engagements, there were no tools engineered for the work. No static analyzers, fuzzers, or reverse engineering tools for Ethereum."
type: post
location: blockchain
alsoIn: [fuzzing-testing/fuzzing, program-analysis/symbolic-execution, program-analysis/reverse-engineering]
authors: ["Dan Guido"]
date: 2018-03-23
featured: false
---

Two years ago, when we began taking on [blockchain security](https://www.trailofbits.com/services/blockchain-security/) engagements, there were no tools engineered for the work. No static analyzers, fuzzers, or reverse engineering tools for Ethereum.

So, we invested significant time and expertise to create what we needed, adapt what we already had, and refine the work continuously over dozens of audits. We’ve filled every gap in the process of creating secure blockchain software.

Today, we’re happy to share most of these tools in the spirit of helping to secure Ethereum’s foundation.

Think of what follows as the roadmap. If you are new to blockchain security, just start at the top. You have all you need. And, if you’re diligent, less reason to worry about succumbing to an attack.

## Development Tools

To build a secure Ethereum codebase: get familiar with known mistakes to avoid, run a static analysis on every new checkin of code, fuzz new features, and verify your final product with symbolic execution.

### 1\. Not So Smart Contracts

This [repository](https://github.com/trailofbits/not-so-smart-contracts) contains examples of common Ethereum smart contract vulnerabilities, including real code. Review this list to ensure you’re well acquainted with possible issues.

The repository contains a subdirectory for each class of vulnerability, such as [integer overflow](https://github.com/trailofbits/not-so-smart-contracts/tree/master/integer_overflow), [reentrancy](https://github.com/trailofbits/not-so-smart-contracts/tree/master/reentrancy), and [unprotected functions](https://github.com/trailofbits/not-so-smart-contracts/tree/master/unprotected_function). Each subdirectory contains its own readme and real-world examples of vulnerable contracts. Where appropriate, contracts that exploit the vulnerabilities are also provided.

[![Asciinema recording of a reentrancy exploit against a vulnerable smart contract](../../assets/posts/use-our-suite-of-ethereum-security-tools/a4eb07aadff2f671811d1efba6686844-hu-74f9ff40f3fee3d8.webp)](https://asciinema.org/a/6W3GSHeisBrohMRqrhbjqg08v)

We use these examples as test cases for our Ethereum bug-finding tools, listed below. The issues in this repository can be used to measure the effectiveness of other tools you develop or use. If you are a smart contract developer, carefully examine the vulnerable code in this repository to fully understand each issue before writing your own contracts.

### 2\. Slither

[Slither](https://github.com/trailofbits/slither) combines a set of static analyses on Solidity that detect common mistakes such as bugs in reentrancy, constructors, method access, and more. Run Slither as you develop, on every new checkin of code. We continuously incorporate new, unique bugs types that we discover in our audits.

[![Asciinema recording of Slither flagging an unprotected function in a Solidity contract](../../assets/posts/use-our-suite-of-ethereum-security-tools/e19ad78d8a4bd88e52250f7fbf411a5a-hu-1e1abfed0840127c.webp)](https://asciinema.org/a/Guu4k6vxgF9C17z3rwhbECCK0)

Running Slither is simple: `$ slither.py contract.sol`

Slither will then output the vulnerabilities it finds in the contract.

### 3\. Echidna

[Echidna](https://github.com/trailofbits/echidna) applies next-generation smart fuzzing to EVM bytecode. Write Echidna tests for your code after you complete new features. It provides simple, high coverage unit tests that discover security bugs. Until your app has 80+% coverage with Echidna, don’t consider it complete.

[![Asciinema recording of echidna-test failing a property in a Solidity contract](../../assets/posts/use-our-suite-of-ethereum-security-tools/b8b2458b2429a3a78e53c6a2d5be1109-hu-1298320e46cf143d.webp)](https://asciinema.org/a/zfeDxWagBIadulMU5mlqYdBGF)

Using Echidna is simple:

1.  Add some Echidna tests to your existing code (like in this [example](https://github.com/trailofbits/echidna/blob/master/solidity/cli.sol)),
2.  Run `./echidna-test contract.sol`, and
3.  See if your invariants hold.

If you want to write a fancier analysis (say, [abstract state machine testing](/blockchain/state-machine-testing-with-echidna/)), we have support for that too.

### 4\. Manticore

[Manticore](https://github.com/trailofbits/manticore) uses symbolic execution to simulate complex multi-contract and multi-transaction attacks against EVM bytecode. Once your app is functional, write Manticore tests to discover hidden, unexpected, or dangerous states that it can enter. Manticore enumerates the execution states of your contract and verifies critical functionality.

[![Asciinema recording of Manticore symbolically executing a BurnableToken contract](../../assets/posts/use-our-suite-of-ethereum-security-tools/2cf29e2bd021c3aea4ac17922d5d3ebe-hu-ae48e6afa3ecbb8.webp)](https://asciinema.org/a/MCIMEImS8wIeHHvWfxiNKMc67)

If your contract doesn’t require initialization parameters, then you can use the command line to easily explore all the possible executions of your smart contract as an attacker or the contract owner:

`manticore contract.sol --contract ContractName --txaccount [attacker|owner]`

Manticore will generate a list of all the reachable states (including assertion failures and reverts) and the inputs that cause them. It will also automatically flag certain types of issues, like integer overflows and use of uninitialized memory.

Using the Manticore API to review more advanced contracts is simple:

1.  [Initialize](https://github.com/trailofbits/manticore/blob/master/examples/evm/complete.py#L26) your contract with the proper values
2.  [Define](https://github.com/trailofbits/manticore/blob/master/examples/evm/complete.py#L32-L37) symbolic transactions to explore potential states
3.  [Review](https://github.com/trailofbits/manticore/blob/master/examples/evm/complete.py#L41-L43) the list of resulting transactions for undesirable states

## Reversing Tools

Once you’ve developed your smart contract, or you want to look at someone else’s code, you’ll want to use our reversing tools. Load the binary contract into Ethersplay or IDA-EVM. For an instruction set reference, use our EVM Opcodes Database. If you’d like to do more complex analysis, use Rattle.

### 1\. EVM Opcode Database

Whether you’re stepping through code in the Remix debugger or reverse engineering a binary contract, you may want to look up details of EVM instructions. This [reference](https://github.com/trailofbits/evm-opcodes) contains a complete and concise list of EVM opcodes and their implementation details. We think this is a big time saver when compared to scrolling through the Yellow Paper, reading Go/Rust source, or checking comments in StackOverflow articles.

### 2\. Ethersplay

[Ethersplay](https://github.com/trailofbits/ethersplay) is a graphical EVM disassembler capable of method recovery, dynamic jump computation, source code matching, and binary diffing. Use Ethersplay to investigate and debug compiled contracts or contracts already deployed to the blockchain.

<iframe src="https://www.youtube-nocookie.com/embed/Zf8nTGYrlyU" title="YouTube video" loading="lazy" allowfullscreen=""></iframe>

Ethersplay takes EVM bytecode as input in either ascii hex encoded or raw binary format. Examples of each are [`test.evm`](https://github.com/trailofbits/ethersplay/blob/master/examples/test.evm) and [`test.bytecode`](https://github.com/trailofbits/ethersplay/blob/master/examples/test.bytecode), respectively. Open the `test.evm` file in Binary Ninja, and it will automatically analyze it, identify functions, and generate a control flow graph.

Ethersplay includes two Binary Ninja plugins to help. “EVM Source Code” will correlate contract source to the EVM bytecode. “EVM Manticore Highlight” integrates Manticore with Ethersplay, graphically highlighting code coverage information from Manticore output.

### 3\. IDA-EVM

[IDA-EVM](https://github.com/trailofbits/ida-evm) is a graphical EVM disassembler for IDA Pro capable of function recovery, dynamic jump computation, applying library signatures, and binary diffing using BinDiff.

<iframe src="https://www.youtube-nocookie.com/embed/oyQiVgao1UM" title="YouTube video" loading="lazy" allowfullscreen=""></iframe>

IDA-EVM allows you to analyze and reverse engineer smart contracts without source. To use it, follow the installation instructions in the readme, then open a .evm or .bytecode file in IDA.

### 4\. Rattle

[Rattle](https://github.com/trailofbits/rattle) is an EVM static analyzer that analyzes the EVM bytecode directly for vulnerabilities. It does this by disassembling and recovering the EVM control flow graph and lifting the operations to a [Single Static Assignment](https://en.wikipedia.org/wiki/Static_single_assignment_form) (SSA) form called [EVM::SSA](https://gist.github.com/withzombies/46b2cf28ffc3850d4de220fa017ae137). EVM::SSA optimizes out all pushes, pops, dups, and swaps, often reducing the instruction count by 75%. Rattle will eventually support storage, memory, and argument recovery as well as static security checks similar to those implemented in Slither.

[Watch Rattle analyze a contract on asciinema](https://asciinema.org/a/py5RpGwdLqOZtsfMt864xO4ZT).

To use Rattle, supply it runtime bytecode from solc or extracted directly from the blockchain:

`$ ./rattle -i path/to/input.evm`

## Work with us

Please, use the tools, file issues in their respective repos, and participate in their feature and bug bounties. Let us know how they could be better on the [Empire Hacking Slack](https://empireslacking.herokuapp.com) in #ethereum.

Now that we’ve introduced each tool, we plan to write follow-up posts that dig into their details.

EDIT August 10th, 2018: We have released a lot more projects since this blog post was written. Here is a short overview:

-   [Awesome Ethereum Security](https://github.com/trailofbits/awesome-ethereum-security) – Curated list of awesome Ethereum security references
-   [Blockchain Security Contacts](https://github.com/trailofbits/blockchain-security-contacts) – Directory of security contacts for blockchain projects
-   [PyEVMAsm](https://github.com/trailofbits/pyevmasm) – EVM assembler/disassembler with a CLI and Python API
-   [Etheno](https://github.com/trailofbits/etheno) – JSON RPC multiplexer, analysis tool wrapper, and test integration tool.
