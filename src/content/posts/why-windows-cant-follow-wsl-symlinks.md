---
title: "Why Windows can’t follow WSL symlinks"
description: "Did you know that symbolic links (or symlinks) created through Windows Subsystem for Linux (WSL) can’t be followed by Windows? I recently encountered this rather frustrating issue as I’ve been using WSL for my everyday work over the last few months."
type: post
location: systems
alsoIn: []
authors: ["Yarden Shafir"]
date: 2024-02-12
featured: false
---

Did you know that symbolic links (or symlinks) created through Windows Subsystem for Linux (WSL) can’t be followed by Windows?

I recently encountered this rather frustrating issue as I’ve been using WSL for my everyday work over the last few months. No doubt others have noticed it as well, so I wanted to document it for anyone who may be seeking answers.

Let’s look at an example of the issue. I’ll use Ubuntu as my Linux client with WSL2 and create a file followed by a symlink to a file in the same directory (via `ln -s`):

```bash
echo "this is a symlink test" > test_symlink.txt
ln -s test_symlink.txt targetfile.txt
```

In WSL, I can easily read both the original file (`test_symlink.txt`) and the symlink (`targetfile.txt`). But when I try to open the symlink from the Windows file explorer, an error occurs:

![The Windows file explorer error](../../assets/posts/why-windows-cant-follow-wsl-symlinks/eed4760dfb9380f1784bfa0079938747-hu-f65f6dcb1b3a6e74.webp)

*The Windows file explorer error*

The same error occurs when I try to access `targetfile.txt` from the command line:

![The command line error](../../assets/posts/why-windows-cant-follow-wsl-symlinks/2975eb419bb03acc57e3282b2768594c-hu-3d5cb27172ad074e.webp)

*The command line error*

Looking at the directory, I can see the target file, but it has a size of 0 KB:

![The symlink in the directory with a size of 0 KB](../../assets/posts/why-windows-cant-follow-wsl-symlinks/1fa6b99998a6b2ba33b3e55e47245a8e-hu-402369f26f91fa2b.webp)

*The symlink in the directory with a size of 0 KB*

And when I run `dir`, I can see that Windows recognizes `targetfile.txt` as an [NTFS junction](https://learn.microsoft.com/en-us/windows/win32/fileio/hard-links-and-junctions) but can’t find where the link points to, like it would for a [native Windows symlink](https://blogs.windows.com/windowsdeveloper/2016/12/02/symlinks-windows-10/):

![Windows can’t find where the link points to](../../assets/posts/why-windows-cant-follow-wsl-symlinks/3b80a8798fdfe3f61f721199f0090759-hu-60bf40ae9fcfb2f3.webp)

*Windows can’t find where the link points to.*

When I asked about this behavior on Twitter, [Bill Demirkapi](https://twitter.com/BillDemirkapi) had an answer—the link that is created by WSL is an “LX symlink,” which isn’t recognized by Windows. That’s because symlinks on Linux are implemented differently than symlinks on Windows: on Windows, a symlink is an object, implemented and interpreted by the kernel. On Linux, a symlink is simply a file with a special flag, whose content is a path to the destination. The path doesn’t even have to be valid!

Using FileTest, we can easily verify that this is a Linux symlink, not a Windows link. If you look carefully, you can even see the path to the destination file in the file’s DataBuffer:

![FileTest verifies the link as a Linux symlink](../../assets/posts/why-windows-cant-follow-wsl-symlinks/cf0e2d50f3b2cf47fab5c4d7b836d393-hu-3f4a3a752d98c12a.webp)

*FileTest verifies the link as a Linux symlink.*

FileTest can also provide a more specific error message regarding the file open failure:

![FileTest’s file open failure error message](../../assets/posts/why-windows-cant-follow-wsl-symlinks/d88a15f35ee60176f9699f7de52b1f84-hu-efc603c0dc9d1c12.webp)

*FileTest’s file open failure error message*

It turns out that trying to open this file with [`NtCreateFile`](https://learn.microsoft.com/en-us/windows/win32/api/winternl/nf-winternl-ntcreatefile) fails with an `STATUS_IO_REPARSE_TAG_NOT_HANDLED` error, meaning that Windows recognizes this file as a reparse point but can’t identify the LX symlink tag and can’t follow it. Windows knows how to handle some parts of the Linux filesystem, [as explained by Microsoft](https://devblogs.microsoft.com/commandline/whats-new-for-wsl-in-windows-10-version-1903/), but that doesn’t include the Linux symlink format.

If I go back to WSL, the symlink works just fine—the system can see the symlink target and open the file as expected:

![The symlink works in WSL](../../assets/posts/why-windows-cant-follow-wsl-symlinks/e23fd72661d1d1e392cf875cd1d47a1b-hu-7b8fe8c256c35e5.webp)

*The symlink works in WSL.*

It’s interesting to note that symlinks created on Windows work normally on WSL. I can create a new file in the same directory and create a symlink for it using the Windows command line (`cmd.exe`):

```bat
echo "this is a test for windows symlink" > test_win_symlink.txt
mklink win_targetfile.txt test_win_symlink.txt
```

Now Windows treats this as a regular symlink that it can identify and follow:

![Windows can follow symlinks created on Windows](../../assets/posts/why-windows-cant-follow-wsl-symlinks/f9ececd552475c6ed758d6958891167c-hu-72fb95fba06dd9d9.webp)

*Windows can follow symlinks created on Windows.*

But the Windows symlink works just as well if we access it from within WSL:

![The Windows symlink can also be accessed from WSL](../../assets/posts/why-windows-cant-follow-wsl-symlinks/862cf2f7ebecdb015874e9c47ccbbdd6-hu-9596972d7893c4fc.webp)

*The Windows symlink can also be accessed from WSL.*

We get the same result if we create a file junction using the Windows command line and try to open it with WSL:

```bat
echo "this is a test for windows junctions" > test_win_junction.txt
mklink /J junction_targetfile.txt test_win_junction.txt
```

This is how the directory now looks from Windows’s point of view:

![The directory from Windows’s point of view](../../assets/posts/why-windows-cant-follow-wsl-symlinks/386dae6308c802ca92d46d352d519bc1-hu-c824a648d7b32555.webp)

*The directory from Windows’s point of view*

And this is how it looks from WSL’s point of view:

![The directory from WSL’s point of view](../../assets/posts/why-windows-cant-follow-wsl-symlinks/3af3c327a873f3aac91d463b45cdd313-hu-1e08d12e695ebdc.webp)

*The directory from WSL’s point of view*

Hard links created by WSL do work normally on Windows, so this issue applies only to symlinks.

To summarize, Windows handles only symlinks that were created by Windows, using its standard tags, and fails to process WSL symlinks of the “LX symlink” type. However, WSL handles both types of symlinks with no issues. If you use Windows and WSL to access the same files, it’s worth paying attention to your symlinks and how they are created to avoid the same issues I ran into.

One last thing to point out is that when Bill Demirkapi tested this behavior, he noticed that Windows could follow WSL’s symlinks when they were created with a relative path but not with an absolute path. On all systems I tested, Windows couldn’t follow any symlinks created by WSL. So there is still some mystery left here to investigate.
