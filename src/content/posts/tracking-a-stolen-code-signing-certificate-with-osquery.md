---
title: "Tracking a stolen code-signing certificate with osquery"
description: "Recently, 2.27 million computers running Windows were infected with malware signed with a stolen certificate from the creators of a popular app called CCleaner, and inserted into its software update mechanism."
type: post
location: vulnerabilities/exploits
alsoIn: [tools, systems]
authors: ["Mike Myers"]
date: 2017-10-10
featured: false
---

Recently, 2.27 million computers running Windows were [infected](http://blog.talosintelligence.com/2017/09/avast-distributes-malware.html) [with](http://blog.talosintelligence.com/2017/09/ccleaner-c2-concern.html) malware signed with a stolen certificate from the creators of a popular app called CCleaner, and inserted into its software update mechanism. Fortunately, signed malware is now simple to detect with [osquery](https://osquery.io) thanks to a pull request submitted by our colleague [Alessandro Gario](https://github.com/facebook/osquery/pull/3716) that adds Windows executable code signature verification (also known as Authenticode). This post explains the importance of code signatures in incident response, and demonstrates a use case for this new osquery feature by using it to detect the recent CCleaner malware.

If you are unfamiliar with osquery, take a moment to read our previous [blog post](/company/windows-network-security-now-easier-with-osquery/) in which we explain why we are osquery evangelists, and how we extended it to run on the Windows platform. Part of osquery’s appeal is its flexibility and open-source model – if there’s another feature you need built, [let us know](https://www.trailofbits.com/contact/)!

## Code-signed malware

[Code signing](https://msdn.microsoft.com/en-us/library/ms537361\(v=vs.85\).aspx) was intended to be an effective deterrent against maliciously modified executables, and to allow a user (or platform owner) to choose whether to run executables from untrusted sources. Unfortunately, on general-purpose computing platforms like Windows, third-party software vendors are individually responsible for protecting their code-signing certificates. Malicious actors realized that they only needed to steal one of these certificates in order to sign malware and make it appear to be from a legitimate software vendor. This realization (and the high-profile Stuxnet incident) began a trend of malware signed with stolen code-signing certificates. It has become a routine feature of criminal and nation-state malware attacks in the past few years, and most recently happened again with an infected software update to the popular app CCleaner.

So, defenders already know that a trust model based on an assumption that all third-party software vendors can protect their code-signing certificates is untenable, and that on platforms like Windows, code-signing is only a weak trust marker or application whitelisting mechanism. But, *there’s another use for code signatures*: incident response. Once a particular signing certificate is known to be stolen, it also works as a telltale indicator of compromise. As the defender you can make lemonade out of these lemons: search for other systems on your network with executables that were also signed with this stolen certificate. The malware might have successfully evaded antivirus-type protections, but any code signed with a known-stolen certificate is an easy red flag: signing can be checked with a 0% chance of any false-positives. osquery offers an ideal method for performing such a search.

## Verifying Authenticode signatures with osquery

New sensors are added to osquery with the addition of “tables,” maintaining the abstraction of all system information as SQL tables.

To add a table to osquery, you first define its spec, or schema. An osquery table spec is just a short description of the table’s columns, their data types, and short descriptions, as well as a reference to the implementation. In Alessandro’s [pull request](https://github.com/facebook/osquery/pull/3716), he added an ‘authenticode’ virtual table for Windows, containing the following columns: path, original\_program\_name (from the publisher), serial\_number, issuer\_name, subject\_name, and result.

Alessandro implemented the code to read code signature and certificate information from the system in osquery/tables/system/windows/authenticode.cpp. The verification of signatures is done using a call to the system API, [WinVerifyTrust()](https://msdn.microsoft.com/en-us/library/windows/desktop/aa388208\(v=vs.85\).aspx).

Here’s a simplified example of using osquery to check a Windows executable’s code signature:

```sql
osquery> SELECT serial_number, issuer_name, subject_name,
    ...> result FROM authenticode
    ...> WHERE path = 'C:\Windows\explorer.exe';
```

![osquery output showing the Authenticode signature details for explorer.exe, including its trusted serial number, issuer, and subject](../../assets/posts/tracking-a-stolen-code-signing-certificate-with-osquery/c203c71672d4e3f4438e85b72a09b2c3-hu-d52711798532f72d.webp)

Most of the columns are self-explanatory. The result values aren’t. “Result” could mean:

| State | Explanation |
| --- | --- |
| missing | Missing signature. |
| invalid | Invalid signature, caused by missing or broken files. |
| untrusted | Signature that could not be validated. |
| distrusted | Valid signature, explicitly distrusted by the user. |
| valid | Valid signature, but which is not explicitly trusted by the user. |
| trusted | Valid signature, trusted by the user. |

## Getting focused results with SQL in osquery

To make the most out of this new functionality, perform JOIN queries with other system tables within osquery. We will demonstrate how using SQL queries enhances system monitoring by reducing the amount of noise when listing processes:

```text
osquery> SELECT process.pid, process.path, authenticode.result
    ...> FROM processes as process
    ...> LEFT JOIN authenticode
    ...> ON process.path = authenticode.path
    ...> WHERE result = 'missing';

+------+-----------------------------------------------------------+---------+
| pid  | path                                                      | result  |
+------+-----------------------------------------------------------+---------+
| 3752 | c:\windows\system32\sihost.exe                            | missing |
| 3872 | C:\Windows\system32\notepad.exe                           | missing |
| 4860 | C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe | missing |
| 5200 | C:\Windows\system32\conhost.exe                           | missing |
| 6040 | C:\Windows\osqueryi.exe                                   | missing |
+------+-----------------------------------------------------------+---------+
```

## Tracking a stolen signing certificate

Assume that you have just learned of a malware campaign. The malware authors code-signed their executables using a code-signing certificate that they stole from a legitimate software vendor. The vendor has responded to the incident by acquiring a new code-signing certificate and redistributing their application signed with the new certificate. In this example, we will use CCleaner. How can you search a machine for any software signed with this stolen certificate, but filter out software signed with the vendor’s new certificate?

### Example 1: Find executables signed with the stolen certificate

```sql
osquery> SELECT files.path, authenticode.subject_name,
    ...>        authenticode.serial_number,
    ...>        authenticode.result AS status
    ...> FROM (
    ...>   SELECT * FROM file
    ...>   WHERE directory = "C:\Program Files\CCleaner"
    ...> ) AS files
    ...> LEFT JOIN authenticode
    ...> ON authenticode.path = files.path
    ...> WHERE authenticode.serial_number == "4b48b27c8224fe37b17a6a2ed7a81c9f";
```

![osquery output listing CCleaner executables signed with the stolen certificate’s serial number](../../assets/posts/tracking-a-stolen-code-signing-certificate-with-osquery/2c07ab2e85291d369f1214fc6d739500-hu-53962d11d274f0cb.webp)

### Example 2: Find executables signed by the affected vendor, but not with their new certificate

```sql
osquery> SELECT files.path, authenticode.subject_name,
    ...>        authenticode.serial_number,
    ...>        authenticode.result AS status
    ...> FROM (
    ...>   SELECT * FROM file
    ...>   WHERE directory = "C:\Program Files\CCleaner"
    ...> ) AS files
    ...> LEFT JOIN authenticode
    ...> ON authenticode.path = files.path
    ...> WHERE authenticode.subject_name LIKE "%Piriform%"
    ...> AND authenticode.serial_number != "52b6a81474e8048920f1909e454d7fc0";
```

![osquery output listing CCleaner executables signed by Piriform that do not use the new certificate’s serial number](../../assets/posts/tracking-a-stolen-code-signing-certificate-with-osquery/7224db924523c45d38815ccd7d813c73-hu-f71c0211f012b2c0.webp)

### Example 3: Code signatures and file hashing

Perhaps you would also like to keep a log of hashes, to keep track of what has been installed:

```sql
SELECT files.path AS path,
    ...>        authenticode.subject_name AS subject_name,
    ...>        authenticode.serial_number AS serial_number,
    ...>        authenticode.result AS status,
    ...>        hashes.sha256 AS sha256
    ...> FROM (
    ...>   SELECT * FROM file
    ...>   WHERE directory = "C:\Program Files\CCleaner"
    ...> ) AS files
    ...> LEFT JOIN authenticode
    ...> ON authenticode.path = files.path
    ...> LEFT JOIN hash AS hashes
    ...> ON hashes.path = files.path
    ...> WHERE authenticode.subject_name LIKE "%Piriform%"
    ...> AND authenticode.serial_number != "52b6a81474e8048920f1909e454d7fc0"
```

![osquery output listing CCleaner executables with their code signature status and SHA-256 file hashes](../../assets/posts/tracking-a-stolen-code-signing-certificate-with-osquery/f8de16e7a8836700c6184c8bef21bbfb-hu-94a84bb2b5b87bc5.webp)

For the purposes of our examples here, notice that we have restricted the searches to “C:\\Program Files\\CCleaner”. You could tailor the scope of your search as desired.

The queries we’ve shown have been run in osquery’s interactive shell mode, which is more appropriate for incident response. You could run any of these queries on a schedule – using osquery for detection rather than response. For this, you would install osqueryd (the osquery daemon) on the hosts you wish to monitor, and configure logging infrastructure to collect the output of these queries (feeding the osquery output to, for example, LogStash / ElasticSearch for later analysis).

## Future osquery Work

In this post we demonstrated the flexibility of osquery as a system information retrieval tool: using familiar SQL syntax, you can quickly craft custom queries that return only the information relevant to your current objective. The ability to check Authenticode signatures is just one use of osquery as a response tool to search for potential indicators of compromise. Many IT and security teams are using osquery for just-in-time incidence response including initial malware detection and identifying propagation.

Trail of Bits was early to recognize osquery’s potential. For over a year we have been adding various features like this one in response to requests from our clients. If you are already using osquery or considering using it and there’s a feature you need built, [let us know](https://www.trailofbits.com/contact/)! We’re ready to help you tailor osquery to your needs.
