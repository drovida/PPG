A short Windows program (icacls) is run again and again, while programs that take 6 seconds (ping to this PC itself) are started beside it. No database took part. A call over 2 s means that the short program had to wait for the long ones.
icacls alone: 75 calls, middle 76 ms, longest 134 ms, over 2 s: 0
the long programs start in the same thread: 180 calls, middle 88 ms, longest 201 ms, over 2 s: 0
the long programs start in another thread: 5 calls, middle 92 ms, longest 6172 ms, over 2 s: 1
