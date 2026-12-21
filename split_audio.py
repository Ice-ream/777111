#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
把整段录音（录音机-20261221-1210.wav）按节点切分成 8 段 mp3，
覆盖 assets/audio/ 下对应节点（民勤3 + 古浪3 + 天祝2；凉州2个不动）。
"""
import subprocess
import os

FFMPEG = r"C:\Users\Night\.workbuddy\binaries\python\versions\3.13.12\Lib\site-packages\imageio_ffmpeg\binaries\ffmpeg-win-x86_64-v9.0.2.exe"
SRC = r"C:\Users\Night\Desktop\武威三农-生图\录音机-20261221-1210.wav"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets", "audio")

# 每个节点：输出文件名, 起始秒, 结束秒
# 凉州两个节点(liangzhou-0/1)保留原音频，不切分
SEGMENTS = [
    ("minqin-0.mp3",   8.6,  38.0),   # 人参果：240多座温室、2.3万、沙窝窝好日子
    ("minqin-1.mp3",  39.4,  64.4),   # 沙葱：割一茬长一茬、四茬、三千斤、包饺子
    ("minqin-2.mp3",  66.7, 111.2),   # 西红柿/务工：雇乡亲、温室连片看订单
    ("gulang-1.mp3", 140.5, 170.2),   # 露天养殖(羊群)：381万存栏、560万出栏、连续6年第一、120亿
    ("gulang-0.mp3", 172.9, 194.0),   # 羊交易市场：进场装车、一小时办完手续
    ("gulang-2.mp3", 195.1, 239.9),   # 产业链服务中心：占六七成、1.5万只、喀什两天
    ("tianzhu-0.mp3", 268.6, 341.5),  # 乡村民宿：十大堡村、3000人次、户均2万、冰沟河、一站式
    ("tianzhu-1.mp3", 343.0, 363.8),  # 乡村运动场：350-400人团队、2026年180万
]

os.makedirs(OUT, exist_ok=True)

for name, start, end in SEGMENTS:
    dur = end - start
    dst = os.path.join(OUT, name)
    cmd = [
        FFMPEG, "-y",
        "-ss", f"{start:.2f}",
        "-t", f"{dur:.2f}",
        "-i", SRC,
        "-vn",
        "-ac", "2",
        "-ar", "44100",
        "-b:a", "128k",
        dst,
    ]
    print(f"[切分] {name}  {start:.1f}s → {end:.1f}s  ({dur:.1f}s)")
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print("  [失败]", r.stderr[-300:])
    else:
        size = os.path.getsize(dst)
        print(f"  [完成] {size/1024:.1f} KB")

print("\n全部完成。输出目录:", OUT)
