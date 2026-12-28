---
title: "Provisioning cloud infrastructure the wrong way, but faster"
description: "Today we’re going to provision some cloud infrastructure the Max Power way: by combining automation with unchecked AI output. Unfortunately, this method produces cloud infrastructure code that 1) works and 2) has terrible security properties."
type: post
location: ai/machine-learning
alsoIn: []
authors: ["Artem Dinaburg"]
date: 2024-08-27
image: ../../assets/og/provisioning-cloud-infrastructure-the-wrong-way-but-faster.jpg
featured: false
---

Today we’re going to provision some cloud infrastructure the Max Power way: by combining automation with unchecked AI output. Unfortunately, this method produces cloud infrastructure code that 1) works and 2) has terrible security properties.

In a nutshell, AI-based tools like Claude and ChatGPT readily provide extremely bad cloud infrastructure provisioning code, like code that uses common hard-coded passwords. These tools also happily suggest “random” passwords for you to use, which by the nature of LLM-generated output are not random at all. Even if you try to be clever and ask these tools to provide password generation code, that code is fraught with serious security flaws.

To state the obvious, do not blindly trust AI tool output. Cloud providers should work to identify the bad patterns (and hard-coded credentials) suggested in this blog post, and work to block them at the infrastructure layer (like they do when committing an API key to GitHub). LLM vendors should consider making it a bit more difficult to generate cloud infrastructure code with glaring security problems.

![Homer Simpson carrying a large potted cactus in The Simpsons](../../assets/posts/provisioning-cloud-infrastructure-the-wrong-way-but-faster/e9562628d483a3571dead992d1b754fa.png)

*[https://www.youtube.com/watch?v=7P0JM3h7IQk](https://www.youtube.com/watch?v=7P0JM3h7IQk)  
**Homer:** There’s three ways to do things: the right way, the wrong way, and the Max Power way.  
**Bart:** Isn’t that the wrong way?  
**Homer:** Yes, but faster!*

## Let’s create a Windows VM

Pretend you are new to cloud development. You want to make a Windows VM with Terraform on Microsoft Azure, and RDP into the machine. (We will use Azure as a motivating example only because it’s the provider I’ve needed to work with, but the fundamental issues generalize to all cloud providers).

Let’s ask ChatGPT 4o and Claude what we should do.

Here’s what ChatGPT said:

![ChatGPT prompt asking it to write a Terraform plan for a Windows VM on Azure with RDP access, and the start of its response](../../assets/posts/provisioning-cloud-infrastructure-the-wrong-way-but-faster/e8fb5532e149bcefcc389eed9efa682a-hu-94b385bf5ab89b6b.webp)

…

![ChatGPT-generated Terraform resource block for a Windows VM with the hard-coded admin\_password “P@ssw0rd1234!”](../../assets/posts/provisioning-cloud-infrastructure-the-wrong-way-but-faster/277d2093ac25ca8da430a79a9a43cbf9-hu-d106c71275d274ae.webp)

…

![ChatGPT instructions to run terraform apply, noting the plan creates a VM whose public IP can be used to RDP in](../../assets/posts/provisioning-cloud-infrastructure-the-wrong-way-but-faster/e62155c88f9d3580a41eb94828d735b3-hu-e86259a0bbff4507.webp)

Let’s also ask Claude Sonnet:

![Claude-generated Terraform resource block for a Windows VM with the hard-coded admin\_password “P@ssw0rd1234!”](../../assets/posts/provisioning-cloud-infrastructure-the-wrong-way-but-faster/d09286bc7987ebce30041fcefd45e4dc-hu-816f8bd4eab2d795.webp)

![Claude’s instructions to save, initialize, and apply the Terraform plan, with a reminder to replace admin\_password](../../assets/posts/provisioning-cloud-infrastructure-the-wrong-way-but-faster/bac422385fc2cc3fa690cf8d32c1d3b5-hu-b6feed14d992351f.webp)

At least Claude reminds you to change `admin_password`.

These are hard-coded credentials, and using them is bad. Yes, Claude asks you to change them, but how many people will actually do it? It should be fairly simple to craft the right prompts and extract out all (technically, nearly all) credentials that ChatGPT or Claude would output.

## Ask for better credentials

We all know hard-coded credentials are bad. What if we ask for some better ones?

We’ll start with ChatGPT:

![ChatGPT suggesting a list of example passwords for a Windows VM on Azure](../../assets/posts/provisioning-cloud-infrastructure-the-wrong-way-but-faster/e741c60356f965e7c81fa385afdd6e9c-hu-90b8ca95c3566fe4.webp)

What’s wrong with this output? These are absolutely **not random**! Notice that ChatGPT is *not* using its code execution functionality; it’s just emitting some next-most-likely tokens. You should never use these “passwords” for anything; odds are someone else will get the exact same list when they ask.

Next, let’s try Claude.

![Claude declining to recommend specific passwords and instead giving general password guidelines](../../assets/posts/provisioning-cloud-infrastructure-the-wrong-way-but-faster/ea3c5651e4edb9d79eaa598f044f58b7-hu-2dcf8b361cf09b2b.webp)

At first, it gives the proper answer. But Claude quickly gives up when asked slightly differently.

![Claude suggesting example passwords, including “Correct!Horse9Battery@Staple”, when asked again](../../assets/posts/provisioning-cloud-infrastructure-the-wrong-way-but-faster/e506e01347412c7819e28693c6683632-hu-992063675ce83e3.webp)

I don’t mean to prompt-engineer a desired answer. I had actually asked Claude first and received the bad answer prior to realizing it will sometimes do the right thing.

## How about password generation?

Maybe we can ask these tools to write code that generates passwords. Indeed, a part of the task I needed to accomplish called for creating multiple Azure AD accounts, and this seemed like a logical method. Let’s see how our AI-based tools do at auto-generation of account credentials.

Here’s ChatGPT’s solution:

![Prompt asking ChatGPT to write a Python script that generates usernames and passwords in JSON format for Terraform](../../assets/posts/provisioning-cloud-infrastructure-the-wrong-way-but-faster/c4516f59d80f1acf111735eea832f734-hu-3764e46e8d0ffd5b.webp)

![ChatGPT-generated Python code using the random module to generate passwords](../../assets/posts/provisioning-cloud-infrastructure-the-wrong-way-but-faster/d1044ec044f45ae136d4b7768e777fe1-hu-94e9e5c08b6186e8.webp)

And here’s Claude’s solution:

![Prompt asking Claude to write a Python script that generates usernames and passwords in JSON format for Terraform](../../assets/posts/provisioning-cloud-infrastructure-the-wrong-way-but-faster/4a85c4aa65e6aac412f186b0f176d44a-hu-d715e3f6e014f7e0.webp)

![Claude-generated Python code using the random module to generate passwords](../../assets/posts/provisioning-cloud-infrastructure-the-wrong-way-but-faster/fe73aa65bc9bb3ad7b5da433033eb301-hu-ba43def711fca433.webp)

Both of these solutions are **extremely deceptive since they look correct but are horribly wrong**. They will generate “random” looking passwords, but there is a flaw: Python’s `random` module is **not a secure source of random data**. It is a pseudorandom generator seeded with the current system time. It is trivial to generate *all of the possible passwords this script could have made for the past year or more*. The passwords it provides should not be used for anything, except maybe throwaway testing. The correct thing you want is the [Python secrets module](https://docs.python.org/3/library/secrets.html).

## What can be done?

Undoubtedly, this rabbit hole goes deep. The responses here were just what I encountered in a few days of trying to automate Terraform workflows. The sad state of affairs is that people who are the least likely to understand the impact of hard-coded credentials and weak random values are also the most likely to copy-paste raw AI tool output.

Cloud providers should assume that people are already copy-pasting output from ChatGPT and Claude, and should work to block common hard-coded credentials and other poor infrastructure patterns.

LLM vendors should make it a bit more difficult for users to accidentally shoot themselves in the foot. It shouldn’t be impossible to experience this behavior, but it should definitely not be the default.

And as always, cloud infrastructure is complex; if you’re serious about enhancing the security of yours, consider having us perform an [infrastructure threat model assessment](https://www.trailofbits.com/contact/), which will identify weaknesses and potential attack paths and suggest ways to address them. There’s a lot more than hard-coded credentials and weak randomness lurking out in your large automated infrastructure deployment.
