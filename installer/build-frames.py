# Rebuilds hands.bin (deflated frames) from hands.c. Only needed if you change the animation.
import subprocess, zlib, os
d = os.path.dirname(os.path.abspath(__file__)); subprocess.check_call(['gcc', '-O3', '-march=native', '-ffast-math', '-fopenmp', d + '/hands.c', '-lm', '-o', '/tmp/hands']); subprocess.check_call(['/tmp/hands', '/tmp/hands.raw'])
c = zlib.compressobj(9, zlib.DEFLATED, -15); raw = open('/tmp/hands.raw', 'rb').read(); open(d + '/hands.bin', 'wb').write(c.compress(raw) + c.flush())
