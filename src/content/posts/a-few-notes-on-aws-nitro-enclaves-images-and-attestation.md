---
title: "A few notes on AWS Nitro Enclaves: Images and attestation"
description: "AWS Nitro Enclaves are locked-down virtual machines with support for attestation. They are Trusted Execution Environments (TEEs), similar to Intel SGX, making them useful for running highly security-critical code. However, the AWS Nitro Enclaves platform lacks thorough documentation and mature tooling."
type: post
location: cryptography/confidential-computing
alsoIn: [secure-engineering/appsec]
authors: ["Paweł Płatek"]
date: 2024-02-16
featured: false
---

[AWS Nitro Enclaves](https://docs.aws.amazon.com/enclaves/latest/user/getting-started.html) are locked-down virtual machines with support for attestation. They are Trusted Execution Environments (TEEs), similar to Intel SGX, making them useful for running highly security-critical code.

However, the AWS Nitro Enclaves platform lacks thorough documentation and mature tooling. So we decided to do some deep research into it to fill in some of the documentation gaps and, most importantly, to find security footguns and offer some advice for avoiding them.

This blog post focuses specifically on enclave images and the attestation process.

First, here’s a tl;dr on our recommendations to avoid security footguns while building and signing an enclave:

-   [ ]  [Minimize implicit trust relationships](/cryptography/confidential-computing/a-few-notes-on-aws-nitro-enclaves-images-and-attestation/#:~:text=there%20are%20quite%20a%20few%20implicit%20trust%20relationships%20involved%20in%20the%20data%20that%20flows%20into%20an%20EIF%20when%20it%20is%20created) when building an enclave image.
    -   [ ]  Check the kernel version and hash.
    -   [ ]  Review the kernel configuration and boot command line.
    -   [ ]  Verify the code of the pre-compiled binaries (the `init` executable, NSM driver, and `linuxkit` tool).
-   [ ]  Verify that [the correct Docker image](/cryptography/confidential-computing/a-few-notes-on-aws-nitro-enclaves-images-and-attestation/#:~:text=When%20building%20EIFs%2C%20you%20should%20at%20least%20make%20sure%20that%20nitro%2Dcli%20uses%20the%20right%20image.) is used to build the enclave image.
-   [ ]  Get the [AWS root certificate](/cryptography/confidential-computing/a-few-notes-on-aws-nitro-enclaves-images-and-attestation/#:~:text=Just%20make%20sure%20to%20get%20the%20AWS%20root%20certificate%20from%20a%20trusted%20source%20and%20to%20verify%20its%20hash.) from a trusted source and verify its hash.
-   [ ]  Ensure that the threat model of your system takes into account the fact that [AWS is a centralized point of trust](/cryptography/confidential-computing/a-few-notes-on-aws-nitro-enclaves-images-and-attestation/#:~:text=This%20means%20that%20you%20must%20completely%20trust%20AWS.).
-   [ ]  [Check PCR-1 and PCR-2](/cryptography/confidential-computing/a-few-notes-on-aws-nitro-enclaves-images-and-attestation/#:~:text=This%20means%20that%20we%20can%20move%20bytes%20between%20adjacent%20sections%20without%20changing%20PCRs.) in addition to PCR-0.
-   [ ]  Be aware that [an EIF’s metadata section is not attested](/cryptography/confidential-computing/a-few-notes-on-aws-nitro-enclaves-images-and-attestation/#:~:text=One%20more%20observation%20is%20that%20the%20metadata%20section%20of%20the%20EIF%20is%20not%20attested.).
-   [ ]  Do not parse EIF signatures—[reconstruct and verify them instead](/cryptography/confidential-computing/a-few-notes-on-aws-nitro-enclaves-images-and-attestation/#:~:text=However%2C%20we%20instead%20recommend%20reconstructing%20the%20COSE_Sign1%20payload%20from%20the%20expected%20PCR%20and%20verifying%20the%20signature%20against%20that.).
-   [ ]  [Do not push unprotected private keys to EC2 instances](/cryptography/confidential-computing/a-few-notes-on-aws-nitro-enclaves-images-and-attestation/#:~:text=Overall%2C%20we%20recommend%20not%20following%20the%20AWS%20documentation%20when%20it%20comes%20to%20signing%20EIFs.%20Instead%2C%20here%20are%20a%20few%20options%20to%20ensure%20that%20EIFs%20are%20signed%20securely%20%28in%20order%20of%20recommendation%29%3A) for enclave signing.
-   [ ]  [Do not use the `nitro-cli describe-eif` command on untrusted EIFs](/cryptography/confidential-computing/a-few-notes-on-aws-nitro-enclaves-images-and-attestation/#:~:text=Therefore%2C%20the%20nitro%2Dcli%20parser%20may%20produce%20different%20measurements%20than%20the%20Hypervisor%20parser.).

## Running an enclave

To run an enclave, use SSH to connect to an AWS EC2 instance and use the [`nitro-cli`](https://docs.aws.amazon.com/enclaves/latest/user/building-eif.html) tool to do the following:

1.  Build an enclave image from a Docker image and a few pre-compiled files.
    -   Docker is used to create an archive of files for the enclave’s user space.
    -   The pre-compiled binaries are described later in this blog post.
2.  Start the enclave from the enclave image.

The enclave image is a binary blob in the enclave image file (EIF) format.

![Figure 1: The flow of building an enclave](../../assets/posts/a-few-notes-on-aws-nitro-enclaves-images-and-attestation/3c538c1592cb534af6583f2bfab0ac38-hu-7c98df6ed9084254.webp)

*Figure 1: The flow of building an enclave*

This is what’s happening under the hood when an enclave is started:

1.  Memory and CPUs are freed from the EC2 instance and reserved for the enclave.
2.  The EIF is copied to the newly reserved memory.
3.  The EC2 instance asks the Nitro Hypervisor to start the enclave.

The Nitro Hypervisor is responsible for securing the enclave (e.g., clearing memory before it’s returned to the EC2 instance). The enclave is attached to its parent EC2 instance and cannot be moved between EC2 instances. All of the code that is executed inside the enclave is provided in the EIF. So what does the EIF look like?

## The EIF format

The best “specification” for the EIF format that we have is the code in the [`aws-nitro-enclaves-image-format`](https://github.com/aws/aws-nitro-enclaves-image-format) repo. The EIF format is rather simple: a header and an array of sections. Each section is a header and a binary blob.

![Figure 2: The header and sections of an EIF](../../assets/posts/a-few-notes-on-aws-nitro-enclaves-images-and-attestation/76af6bf8478c90743d39af220c8f1858-hu-3883a02210376f82.webp)

*Figure 2: The header and sections of an EIF*

The CRC32 checksum is computed over the header (minus 4 bytes reserved for the checksum itself) and all of the sections (including the headers).

There are five types of EIF sections:

| Section type | Format | Description |
| --- | --- | --- |
| Kernel | Binary | A [bzImage](https://en.wikipedia.org/wiki/Vmlinux#bzImage) file |
| Cmdline | String | The boot command line for the kernel |
| Metadata | JSON | The build information, such as the kernel configuration and the Cargo and Docker versions used |
| Ramdisk | [cpio](https://docs.kernel.org/driver-api/early-userspace/buffer-format.html) | The bootstrap ramfs, which includes the NSM driver and [`init`](https://en.wikipedia.org/wiki/Init) file |
| Ramdisk | [cpio](https://docs.kernel.org/driver-api/early-userspace/buffer-format.html) | The user space ramfs, which includes files from the Docker image |
| Signature | [CBOR](https://cbor.io/) | A vector of tuples in the form (certificate, signature) |

So with an EIF, we have all that’s needed to run a VM: a kernel image, a command line for it, bootstrap binaries (the NSM driver and `init` executable), and a user space filesystem.

But where does this data come from, and can you trust it?

## Who do you trust?

Before we get into the details, you should know that **there are quite a few implicit trust relationships involved in the data that flows into an EIF when it is created**. For that reason, it is important to verify how data gets into your EIF images.

To verify dataflows into an EIF image, we need to look into the [`enclave_build`](https://github.com/aws/aws-nitro-enclaves-cli/tree/v1.2.2/enclave_build) package that is [used by the `nitro-cli` tool](https://github.com/aws/aws-nitro-enclaves-cli/blob/v1.2.2/src/lib.rs#L128-L143).

A kernel image (which is a bzImage file), the `init` executable, and the NSM driver are pre-compiled and stored in the [`/usr/share/nitro_enclaves/blobs/`](https://github.com/aws/aws-nitro-enclaves-cli/blob/v1.2.2/src/lib.rs#L49-L49) folder (on an EC2 instance). They are pulled to the instance when the [`aws-nitro-enclaves-cli-devel`](https://amazonlinux.pkgs.org/2023/amazonlinux-x86_64/aws-nitro-enclaves-cli-devel-1.2.2-0.amzn2023.x86_64.rpm.html) package is installed.

![Figure 3: Part of the Nitro Enclaves CLI installation documentation](../../assets/posts/a-few-notes-on-aws-nitro-enclaves-images-and-attestation/d24231f1e5175e261005328ef48a61b1.png)

*Figure 3: Part of the Nitro Enclaves CLI installation [documentation](https://docs.aws.amazon.com/enclaves/latest/user/nitro-enclave-cli-install.html)*

The pre-compiled binaries of the kernel image, the `init` executable, and the NSM driver are generated by the code in the [`aws-nitro-enclaves-sdk-bootstrap`](https://github.com/aws/aws-nitro-enclaves-sdk-bootstrap) repo, according to the repo’s README (though we have no way to verify this claim). That code does the following:

-   Downloads and builds the kernel, using a [custom kernel configuration](https://github.com/aws/aws-nitro-enclaves-sdk-bootstrap/blob/3f79674465f816eeffe4482e1240b792ff75d2d9/configs/microvm-kernel-config-x86_64)
-   [Verifies the kernel’s signature](https://www.kernel.org/signature.html) with the gpg2 tool (trusting keys belonging to `torvalds@kernel.org` and `gregkh@kernel.org`)
-   Builds the `init` executable that will be used to bootstrap the system
-   Builds the NSM driver that will be used by the enclave to communicate with the Nitro Hypervisor

The binaries can also be found in the [`aws-nitro-enclaves-cli`](https://github.com/aws/aws-nitro-enclaves-cli/tree/v1.2.2/blobs) repo. We can compare SHA-384 hashes of the pre-compiled binaries from the three sources—the EC2 instance, the `aws-nitro-enclaves-cli` repo, and those generated by the `aws-nitro-enclaves-sdk-bootstrap` repo (for `nitro-cli` version 1.2.2):

|  | In the EC2 instance | In aws-nitro-enclaves-cli | Built with aws-nitro-enclaves-sdk-bootstrap |
| --- | --- | --- | --- |
| Kernel | `127b32...9821c4` | `127b32...9821c4` | `4b3719...016c58` |
| Kernel config | `e9704c...7d9d35` | `e9704c...7d9d35` | `9e634d...663f99` |
| Cmdline | `cefb92...ab0b0f` | `cefb92...ab0b0f` | N/A |
| `init` | `7680fd...a435bb` | `e23a90...4272ea` | `601ec5...d4b25e` |
| NSM driver | `2357cb...8192c` | `993d1f...657b50` | `96d0df...4f5306` |
| `linuxkit` | `31ed3c...035664` | `581ddc...2ee024` | N/A |

The kernel source code is obtained securely and the hashes are consistent. A manually built kernel has a different hash than that of the pre-compiled kernel probably because its configuration is different. We can manually verify the kernel’s configuration and boot command line, so their hashes are not so important.

**Interestingly, the hashes of the `init` and the NSM driver are completely off.** To ensure that these executables were not maliciously modified, we would have to build them from the source code and debug the differences between the freshly built and pre-compiled versions (with a tool like [GDB](https://www.sourceware.org/gdb/) or [Ghidra](https://ghidra-sre.org/)). Alternatively, we have to trust that the pre-compiled files are safe to use.

Next, there are the ramdisk sections, which are simply cpio archives that store binary files. There are at least two ramdisks in every EIF:

-   The first ramdisk contains the `init` executable and the NSM driver.
    -   `init` [installs the NSM driver](https://github.com/aws/aws-nitro-enclaves-sdk-bootstrap/blob/3f79674465f816eeffe4482e1240b792ff75d2d9/init/init.c#L386), [`chroot`s to the `rootfs/` directory](https://github.com/aws/aws-nitro-enclaves-sdk-bootstrap/blob/3f79674465f816eeffe4482e1240b792ff75d2d9/init/init.c#L429), and calls [`execvpe` on the `.cmd` file](https://github.com/aws/aws-nitro-enclaves-sdk-bootstrap/blob/3f79674465f816eeffe4482e1240b792ff75d2d9/init/init.c#L297) with the environment variables from the `.env` file.
-   The second ramdisk is created from the Docker image provided to the `nitro-cli` command.
    -   It stores a command that `init` uses to pivot (in the `.cmd` file), environment variables (in the `.env` file), and all files from the Docker image (in the `rootfs/` directory).
    -   The command and environment variables are parsed from the Dockerfile.

To construct cpio archives for ramdisks, the [`nitro-cli` tool uses](https://github.com/aws/aws-nitro-enclaves-cli/blob/v1.2.2/enclave_build/src/lib.rs#L221-L231) the [`linuxkit`](https://github.com/linuxkit/linuxkit) tool, which is downloaded along with the other pre-compiled files. AWS uses [“a slightly modified”](https://github.com/aws/aws-nitro-enclaves-cli/blob/v1.2.2/src/lib.rs#L302-L302) version of the tool (that’s why the hashes don’t match). `linuxkit` [downloads the Docker image](https://github.com/linuxkit/linuxkit/blob/v0.8.1/docs/image-cache.md) and extracts files from it, trying to [make identical, reproducible copies of them](https://github.com/linuxkit/linuxkit/blob/v0.8/docs/reproducible-builds.md). Notably, `nitro-cli` uses version 0.8 of `linuxkit`, which is outdated.

![Figure 4: A depiction of how an EIF is created](../../assets/posts/a-few-notes-on-aws-nitro-enclaves-images-and-attestation/32296d8993c580c9102d8baa54434c88-hu-bf0545665478f070.webp)

*Figure 4: A depiction of how an EIF is created*

Here’s how nitro-cli gets the Docker image used to build an EIF:

1.  [`nitro-cli` builds the image locally](https://github.com/aws/aws-nitro-enclaves-cli/blob/v1.2.2/src/lib.rs#L151-L167) if the `--docker-dir` command line option is provided.
2.  Otherwise, `nitro-cli` checks if the image is locally available.
3.  If it’s not, then it pulls the image using the [`shiplift`](https://crates.io/crates/shiplift) library and [credentials from a local file](https://github.com/aws/aws-nitro-enclaves-cli/blob/v1.2.2/enclave_build/src/docker.rs#L56-L56).
4.  `linuxkit` also tries to use locally available images; if images are not locally available, it pulls them from a remote registry [using credentials obtained through the `docker login` command](https://github.com/linuxkit/linuxkit/blob/v0.8/docs/yaml.md).

Producing enclaves from Docker files in a reproducible, transparent, and easy-to-audit way is tricky—you can read more about that fact in Artur Cygan’s “[Enhancing trust for SGX enclaves](/cryptography/confidential-computing/enhancing-trust-for-sgx-enclaves/)” blog post. **When building EIFs, you should at least make sure that `nitro-cli` uses the right image.** To do so, consult the Docker build logs (as Docker images and the daemon do not store information about image origin).

## What do you attest?

The main feature of AWS Nitro Enclaves is [cryptographic attestation](https://docs.aws.amazon.com/enclaves/latest/user/set-up-attestation.html). A running enclave can ask the Nitro Hypervisor to compute (measure) hashes of the enclave’s code and sign them with AWS’s private key, or [more precisely with a certificate](https://docs.aws.amazon.com/enclaves/latest/user/verify-root.html#validation-process) that is signed by a certificate that is signed by a certificate… that is signed by the AWS root certificate.

You can use the cryptographic attestation feature to establish trust between an enclave’s source code and the code that is actually executed. **Just make sure to get the AWS root certificate from a trusted source and to verify its hash.**

What’s important is the fact that AWS owns both the attestation key and the infrastructure. **This means that you must completely trust AWS.** If AWS is compromised or acts maliciously, it’s game over. This security model is different from the SGX architecture, where trust is divided between Intel (the attestation key owner) and a cloud provider.

When the Hypervisor signs an enclave’s hashes, it’s specifically signing a CBOR-encoded document specified in the [`aws-nitro-enclaves-nsm-api`](https://github.com/aws/aws-nitro-enclaves-nsm-api/blob/v0.4.0/docs/attestation_process.md#22-attestation-document-specification) repo. There are a few items in the document, but for now we are interested in the [platform configuration registers (PCRs)](https://docs.aws.amazon.com/enclaves/latest/user/set-up-attestation.html#where), which are measurements (cryptographic hashes) associated with the enclave. The first three PCRs are the hashes of the enclave’s code.

![Figure 5: The first three PCRs of an enclave](../../assets/posts/a-few-notes-on-aws-nitro-enclaves-images-and-attestation/773de45e851f15dd8019b2336933a3ce-hu-35bc856e8e8c74ab.webp)

*Figure 5: The first three PCRs of an enclave*

PCRs 0 through 2 are just [SHA-384 hashes](https://github.com/aws/aws-nitro-enclaves-cli/blob/v1.2.2/enclave_build/src/lib.rs#L278-L278) over the sections’ data:

-   PCR-0: `sha384('\0'*48 | sha384(Kernel | Cmdline | Ramdisk[:]))`
-   PCR-1: `sha384('\0'*48 | sha384(Kernel | Cmdline | Ramdisk[0]))`
-   PCR-2: `sha384('\0'*48 | sha384(Ramdisk[1:]))`

As you can see, there is no domain separation between the sections’ data—sections are simply concatenated. Moreover, PCR hashes do not include the section headers. **This means that we can move bytes between adjacent sections without changing PCRs.** For example, if we strip bytes from the beginning of the second ramdisk and append them to the first one, the PCR-0 measurement won’t change. That’s a [ticking pipe bomb](https://www.youtube.com/watch?v=afFb2uEKjgs), but it is currently not exploitable. Regardless, we recommend checking PCR-1 and PCR-2 in addition to PCR-0 whenever possible.

**One more observation is that the metadata section of the EIF is not attested.** It’s unspecified how and when users should use that section, so it’s hard to imagine an exploit scenario for this property. Just make sure your system’s security doesn’t depend on content from that section.

## Where do you sign?

Finally, we’ll discuss the signature section of the EIF. This section contains a CBOR-encoded vector of tuples, each of which is a certificate-signature pair. The signature is a CBOR-encoded [`COSE_Sign1` structure](https://www.rfc-editor.org/rfc/rfc8152#section-4.2) that contains the encoded payload (tuples of PCR index-value pairs), the actual signature over the payload, and some metadata. The certificate is in PEM format.

```text
Section = [(certificate, COSE structure), (certificate, COSE structure), …]
COSE structure = COSE_Sign1([(PCR index, PCR value), (PCR index, PCR value), …])
COSE_Sign1(payload) = structure {
    payload = payload
    signature = sign(payload)
    metadata = signing algorithm (etc)
}
```

In the current version of the EIF format, the section contains only the signature for PCR-0, the hash of the entire enclave image. (But note that you can make an EIF with many signature elements; it will still be run by the Hypervisor, but it won’t validate signatures after the first one.)

The signing code is implemented by the [`aws-nitro-enclaves-cose` library](https://github.com/aws/aws-nitro-enclaves-image-format/blob/7e8252c641e8bc18a073e3af94f95141ce4e261d/src/utils/mod.rs#L296-L300).

PCR-8 is a hash of the EIF file’s signing certificate and is computed as follows. The certificate first is [decoded from its original PEM format and encoded as DER](https://github.com/aws/aws-nitro-enclaves-image-format/blob/7e8252c641e8bc18a073e3af94f95141ce4e261d/src/utils/eif_reader.rs#L179-L186).

```text
PCR-8 = sha384('\0'*48 | sha384(SignatureSection[0].certificate))
```

Now, how do you validate the signature? The [documentation](https://github.com/aws/aws-nitro-enclaves-cli/blob/v1.2.2/docs/image_signing.md#how-to-verify-the-signature) instructs users to *decrypt* the payload from the `COSE_Sign1` object to get the PCR index-value pair and compare the PCR value with the expected PCR. We think there is a terminology issue here and that they mean to *verify* the actual signature, and then extract the PCR from the payload and compare it with the expected one. **However, we instead [recommend reconstructing](https://words.filippo.io/dispatches/reconstruct-vs-validate/) the `COSE_Sign1` payload from the expected PCR and verifying the signature against that.** That should save you from encountering bugs due to invalid parsing. (We discuss such bugs in the next section.)

The official way to [sign an enclave is to use the `nitro-cli` tool](https://docs.aws.amazon.com/enclaves/latest/user/set-up-attestation.html#pcr8) on an EC2 instance (figure 6). That forces you to push a private key to the instance (figure 7). That’s really not an ideal way to handle private keys. Even worse, the AWS documentation doesn’t instruct users to protect their keys with passphrases…

But there’s nothing stopping you from running `nitro-cli` outside of an EC2 instance, or even from running it in an offline environment. After all, the EIF is just a bunch of headers and binary blobs—the Nitro Hypervisor is not required to build and sign the image. The AWS repository even has an [example of building an EIF in a Docker container](https://github.com/aws/aws-nitro-enclaves-cli/blob/v1.2.2/Makefile#L170). Moreover, there is [pending PR](https://github.com/aws/aws-nitro-enclaves-cli/pull/406) in the `aws-nitro-enclaves-cli` repository that will enable EIFs to be signed with KMS once merged.

![Figure 6: The AWS documentation states that nitro-cli must be run on an EC2 instance.](../../assets/posts/a-few-notes-on-aws-nitro-enclaves-images-and-attestation/e61344ecfdbf961adcb827470e8f8785.png)

*Figure 6: The [AWS documentation](https://docs.aws.amazon.com/enclaves/latest/user/nitro-enclave-cli.html) states that nitro-cli must be run on an EC2 instance.*

```bash
nitro-cli build-enclave --docker-uri hello-world:latest --output-file
hello-signed.eif --private-key key_name.pem --signing-certificate certificate.pem
```

*Figure 7: [Private keys must be stored in a local file.](https://docs.aws.amazon.com/enclaves/latest/user/nitro-enclave-cli.html)*

**Overall, we recommend not following the AWS documentation when it comes to signing EIFs. Instead, here are a few options to ensure that EIFs are signed securely (in order of recommendation):**

-   Push your private key and Docker image to an offline environment and sign the EIF there.
-   Modify `nitro-cli` to enable more secure signing (with HSM, KMS, keyring, etc.).
-   Wait for the `nitro-cli` PR that will enable EIFs to be signed with KMS to be merged; that way, you won’t have to modify `nitro-cli` yourself to do so.
-   Push your private key to your EC2 instance and sign the EIF there, as AWS recommends, but protect the key with a passphrase first. (`nitro-cli` will ask for the passphrase while building the EIF.)

## How do you parse?

Now that we know what an enclave image looks like, we’ll discuss how it is parsed. If you are familiar with security bugs in file format parsers, you’ve probably already spotted ambiguities and potential issues in the parsing process.

There are two EIF parsers:

1.  Public one: The `nitro-cli describe-eif` command
2.  Private one: Used by the Nitro Hypervisor to start an enclave

The parser we care about is the private one—it provides the Hypervisor with an actual view of the EIF. However, it is not open sourced, and there is no specification on the EIF format, so we don’t have any insight into how the private parser actually works. To get some understanding of the private parser’s behavior, we have to treat it as a black box and run experiments on it. By modifying valid EIFs and trying to run them on the Hypervisor, I came up with some answers to the following questions, some of which I included in an [issue](https://github.com/aws/aws-nitro-enclaves-image-format/issues/19) I submitted to the `aws-nitro-enclaves-image-format` repo:

-   Is the CRC32 checksum verified? Yes. The enclave does not boot if the CRC32 checksum is invalid.
-   Can an EIF have more than two ramdisk sections? **Yes. All ramdisk sections are just concatenated together.**
-   Can you truncate (corrupt) a cpio archive in a ramdisk section? **Yes! Some cpio errors are ignored by the Hypervisor.**
-   Can an EIF have more than a single kernel or cmdline section? Probably not, but it’s hard to ensure that something is not possible.
-   Can you swap sections of different types (e.g., put the cmdline section before the kernel section)? Yes. Doing so changes the PCR-0 measurement.
-   Are the section sizes indicated in the EIF header metadata validated against the sizes indicated in the sections’ actual headers? Yes.
-   Can an EIF contain data between its sections? Yes. If so, the CRC32 checksum is also computed over that data.
-   Is an EIF header’s `num_sections` field validated against items in the section sizes and section offsets? No. Items after `num_sections` are ignored.
-   Do the sizes in the `section_sizes` array include section headers? No. The array stores data lengths only.
-   Can an EIF have more than one PCR index-value tuple in the signature section? No.
-   Can an EIF use an empty PCR index-value vector? No.
-   Can you sign a PCR other than PCR-0? **It’s complicated, but no. The PCR index can be arbitrary data (not even a number), but the value must be a PCR-0 value.**
-   Can an EIF store more than one certificate-signature pair in the signature section? Yes.
-   Are all certificate-signature pairs validated? No. Only the first pair is validated.

If you compare the findings above with the `nitro-cli` parser code you will see that the two parsers work differently. Maybe the most important difference is that the `nitro-cli` parser does not respect the header metadata like `num_sections` and the section offsets. **Therefore, the `nitro-cli` parser may produce different measurements than the Hypervisor parser.** We recommend not using the `nitro-cli describe-eif` command to learn the PCRs of untrusted EIFs. Instead, build your EIFs from sources or run them and use the `nitro-cli describe-enclaves` command. That command consults the Hypervisor for measurements.

## Why is this relevant?

We run code in TEEs like AWS Nitro Enclaves when that code is highly security-critical, so we have to get the details right. But the documentation on AWS Nitro Enclaves is severely lacking, making it hard to understand those details. The feature also lacks mature tooling and contains several security footguns. So if you’re going to use AWS Nitro Enclaves, be sure to follow the checklist provided in the beginning of this post! And if you need further guidance, our AppSec team holds regular office hours. [Contact](https://www.trailofbits.com/contact/) us to schedule a meeting where you can ask our experts any questions.

To learn more about AWS, check out Scott Arciszewski’s blog post “[Cloud cryptography demystified: Amazon Web Services](/cryptography/applied/cloud-cryptography-demystified-amazon-web-services/)” and Joop van de Pol’s blog post “[A trail of flipping bits](/cryptography/applied/a-trail-of-flipping-bits/)” about TEE-specific issues.
