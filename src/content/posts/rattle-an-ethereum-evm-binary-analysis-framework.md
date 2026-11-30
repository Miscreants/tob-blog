---
title: "Rattle – an Ethereum EVM binary analysis framework"
description: "Most smart contracts have no verified source code, but people still trust them to protect their cryptocurrency. What’s more, several large custodial smart contracts have had security incidents. The security of contracts that exist on the blockchain should be independently ascertainable."
type: post
location: blockchain
alsoIn: [program-analysis/static-analysis]
authors: ["Ryan Stortz"]
date: 2018-09-06
featured: false
---

Most smart contracts have no verified source code, but people still trust them to protect their cryptocurrency. What’s more, several large custodial smart contracts have had security incidents. The security of contracts that exist on the blockchain should be independently ascertainable.

## Ethereum VM (EVM) Bytecode

Ethereum contracts are compiled to EVM – the Ethereum Virtual Machine. As blocks are mined, EVM is executed and its resulting state is encoded into the blockchain forever. Everyone has access to this compiled EVM code for every smart contract on the blockchain — but reviewing EVM directly isn’t easy.

EVM is a [RISC](https://en.wikipedia.org/wiki/Reduced_instruction_set_computer) [Harvard-architecture](https://en.wikipedia.org/wiki/Harvard_architecture) [stack machine](https://en.wikipedia.org/wiki/Stack_machine), which is fairly distinct in the world of computer architectures. EVM has around 200 instructions which push and pop values from a stack, occasionally performing specific actions on them (e.g. ADD takes two arguments of the stack, adds them together, and pushes the result back to the stack). If you’re familiar with [reverse polish notation (RPN)](https://en.wikipedia.org/wiki/Reverse_Polish_notation) calculators, then stack machines will appear similar. Stack machines are easy to implement but difficult to reverse-engineer. As a reverse-engineer, I have no registers, local variables, or arguments that I can label and track when looking at a stack machine.

For these reasons, I created [Rattle](https://github.com/trailofbits/rattle), a framework which turns the stack machine into an infinite-register [SSA](https://en.wikipedia.org/wiki/Static_single_assignment_form) form.

## Rattle

Rattle is an EVM binary static analysis framework designed to work on deployed smart contracts. Rattle takes EVM byte strings, uses a flow-sensitive analysis to recover the original control flow graph, lifts the control flow graph into an SSA/infinite register form, and optimizes the SSA – removing DUPs, SWAPs, PUSHs, and POPs. Converting the stack machine to SSA form removes 60%+ of EVM instructions and presents a much friendlier interface to those who wish to read the smart contracts they’re interacting with.

## Demo

As an example, we will analyze the infamous [King of Ether contract](https://github.com/trailofbits/not-so-smart-contracts/blob/master/unchecked_external_call/KotET_source_code/KingOfTheEtherThrone.sol).

First in [Ethersplay](https://github.com/trailofbits/ethersplay), our Binary Ninja plug-in for analyzing Ethereum Smart Contracts:

![Figure 1: The King of Ether contract as disassembled by Ethersplay](../../assets/posts/rattle-an-ethereum-evm-binary-analysis-framework/7ac597130de374c6a088a94e6b593552-hu-a79bd5c6ce345735.webp)

*Figure 1: The King of Ether contract as disassembled by Ethersplay*

In Ethersplay, we can see there are 43 instructions and 5 basic blocks. The majority of the instructions are pure stack manipulation instructions (e.g. PUSH, DUP, SWAP, POP). Interspersed in the blocks are the interesting instructions (e.g. CALLVALUE, SLOAD, etc.).

Now, analyze the contract with Rattle and observe the output for the same function. We run Rattle with optimizations, so constants are folded and unneeded blocks are removed.

```bash
python3 rattle-cli.py --input inputs/kingofether/KingOfTheEtherThrone.bin -O
```

The Rattle CLI interface generates graphviz files for each function that it can identify and extract.

![Figure 2: The King of Ether contract as recovered by Rattle](../../assets/posts/rattle-an-ethereum-evm-binary-analysis-framework/6eb8ae712f36659db6e15d8d52314508-hu-7f614ff4bef160d8.webp)

*Figure 2: The King of Ether contract as recovered by Rattle*

As you can see, Rattle optimized the `numberOfMonarchs()` function to only 12 instructions. Rattle eliminated 72% of the instructions, assigned registers you can track visually, and removed an entire basic block. What’s more, Rattle recovered the used storage location and the ABI of the function.

Rattle will help organizations and individuals study the contracts they’re interacting with and establish an informed degree of trust to the contracts’ security. If your contracts’ source code isn’t available or can’t be verified, then you should run Rattle.

[Get Rattle](https://github.com/trailofbits/rattle) on our GitHub and try it out for yourself.
