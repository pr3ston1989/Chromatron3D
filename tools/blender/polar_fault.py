"""Glacier centreline in deck coordinates. Blender Y is minus the returned Z."""
from math import sin


def glacier_fault(x):
    offset = x - 28.75
    return 6.9 + .19 * offset + .67 * sin(offset * .22)
