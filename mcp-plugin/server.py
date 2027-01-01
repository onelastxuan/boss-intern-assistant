#!/usr/bin/env python3
"""Backward-compatible CLI entrypoint for `python mcp-plugin/server.py`."""

from boss_intern_mcp.server import main

if __name__ == "__main__":
    main()
