// Draws the two reaching hands as ASCII frames. Build: gcc -O3 -march=native -ffast-math hands.c -lm
// Output: magic, cols, rows, frames, fps, loopStart, then per frame a character plane and a brightness plane.
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#define W 216
#define H 66
#define CW 5.f
#define CH 9.f
#define FPS 20
#define FR 230
#define LOOP 170
typedef struct { float x, y, z; } V; typedef struct { V a, b; float ra, rb; } C;
static V v(float x, float y, float z) { V r = {x, y, z}; return r; }
static C cs[2][40]; static int nc[2]; static float ox[2], oy[2], sc = 222;
static void cap(int h, V a, V b, float ra, float rb) { C c = {a, b, ra, rb}; cs[h][nc[h]++] = c; }
static float sdc(const C *c, V p) { float bx = c->b.x - c->a.x, by = c->b.y - c->a.y, bz = c->b.z - c->a.z, px = p.x - c->a.x, py = p.y - c->a.y, pz = p.z - c->a.z; float t = (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz + 1e-6f); t = t < 0 ? 0 : t > 1 ? 1 : t; px -= bx * t; py -= by * t; pz -= bz * t; return sqrtf(px * px + py * py + pz * pz) - (c->ra + (c->rb - c->ra) * t); }
static float smin(float a, float b, float k) { float h = k - fabsf(a - b); if (h < 0) h = 0; return (a < b ? a : b) - h * h * .25f / k; }
static float sd(int h, V p) { float d = 9; for (int i = 0; i < nc[h]; i++) d = smin(d, sdc(&cs[h][i], p), i < 7 ? .09f : .035f); return d; }
static void finger(int h, V m, float len, float a1, float a2, float a3, float r, float zs) { // angles are downward bends, in radians
  float l[3] = {len * .46f, len * .3f, len * .24f}, a[3] = {a1, a1 + a2, a1 + a2 + a3}, rr[4] = {r, r * .88f, r * .76f, r * .62f}; V p = m;
  for (int i = 0; i < 3; i++) { V q = v(p.x + cosf(a[i]) * l[i], p.y - sinf(a[i]) * l[i], p.z + zs * l[i]); cap(h, p, q, rr[i], rr[i + 1]); p = q; if (i < 2) cap(h, v(p.x, p.y, p.z), v(p.x + .001f, p.y, p.z), rr[i + 1] * 1.1f, rr[i + 1] * 1.1f); }
}
static void pose(int h, float relax, float t) { // both built pointing right; hand 1 is mirrored when drawn
  nc[h] = 0; float w = .025f * sinf(t * 2.0944f + h * 1.7f), k = h ? 0 : 1; V wr = v(-.42f, h ? .07f : .2f, 0);
  cap(h, v(-3.2f, h ? .34f : 1.02f, -.05f), v(-1.5f, h ? .17f : .52f, 0), .36f, .27f); cap(h, v(-1.5f, h ? .17f : .52f, 0), wr, .27f, .165f);
  V m[4] = {v(.28f, .13f, .2f), v(.3f, .1f, .04f), v(.24f, .04f, -.12f), v(.13f, -.03f, -.26f)};
  for (int i = 0; i < 4; i++) cap(h, v(wr.x, wr.y - .02f * i, .1f - .07f * i), m[i], .15f, .115f - .006f * i);
  cap(h, v(-.25f, wr.y - .1f, .1f), v(.1f, -.06f, .12f), .15f, .12f);
  finger(h, m[0], .84f, (k ? .06f : -.02f) + relax * .1f + w, k ? .2f : .06f, k ? .22f : .08f, .098f, .02f);
  finger(h, m[1], .9f, (k ? .42f : .52f) + relax * .12f + w * 1.3f, k ? .5f : .72f, k ? .3f : .42f, .1f, .02f);
  finger(h, m[2], .84f, (k ? .66f : .78f) + relax * .12f + w * 1.6f, k ? .6f : .82f, k ? .34f : .45f, .095f, 0);
  finger(h, m[3], .68f, (k ? .78f : .9f) + relax * .14f + w * 2, k ? .56f : .76f, k ? .32f : .42f, .082f, -.03f);
  V a = v(-.26f, wr.y - .12f, .16f), b = v(.02f, k ? -.3f : -.27f, .34f), c = v(.26f, k ? -.44f : -.37f, .4f), d = v(.46f, (k ? -.5f : -.39f) + w, .4f); cap(h, a, b, .13f, .105f); cap(h, b, c, .098f, .084f); cap(h, c, d, .08f, .058f);
}
static float shade(float px, float py, int *hit) { // pixel centre to light
  *hit = 0; float best = -9, lum = 0;
  for (int h = 0; h < 2; h++) {
    float x = (px - ox[h]) / sc * (h ? -1 : 1), y = -(py - oy[h]) / sc; if (x > 1.35f || y > 1.5f || y < -1.35f) continue;
    float z = 1.1f; int ok = 0; for (int i = 0; i < 56 && z > -1.1f; i++) { float d = sd(h, v(x, y, z)); if (d < .004f) { ok = 1; break; } z -= d * .92f; }
    if (!ok || z < best) continue; best = z; *hit = 1; const float e = .012f; V p = v(x, y, z);
    float nx = sd(h, v(x + e, y, z)) - sd(h, v(x - e, y, z)), ny = sd(h, v(x, y + e, z)) - sd(h, v(x, y - e, z)), nz = sd(h, v(x, y, z + e)) - sd(h, v(x, y, z - e)), l = 1 / sqrtf(nx * nx + ny * ny + nz * nz + 1e-9f); nx *= l; ny *= l; nz *= l;
    float dif = nx * -.25f + ny * .72f + nz * .5f; if (dif < 0) dif = 0; float ao = sd(h, v(p.x + nx * .13f, p.y + ny * .13f, p.z + nz * .13f)) / .13f; ao = ao < .1f ? .1f : ao > 1 ? 1 : ao;
    float rim = powf(1 - fmaxf(0, nz), 2.4f); lum = (.16f + .8f * dif) * (.3f + .7f * ao) + .75f * rim;
  }
  return lum;
}
static float ease(float t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
static const char *G[6][7] = {
 {"  ####  ", " ##  ## ", "##    ##", "########", "##    ##", "##    ##", "##    ##"}, {" ###### ", "##    ##", "##      ", "##      ", "##      ", "##    ##", " ###### "}, {"####### ", "##    ##", "##    ##", "####### ", "##  ##  ", "##   ## ", "##    ##"},
 {" ###### ", "   ##   ", "   ##   ", "   ##   ", "   ##   ", "   ##   ", " ###### "}, {" ###### ", "##    ##", "##    ##", "##    ##", "##    ##", "##    ##", " ###### "}, {"##    ##", "###   ##", "####  ##", "## ## ##", "##  ####", "##   ###", "##    ##"}};
static uint32_t hsh(uint32_t a) { a ^= a >> 16; a *= 0x7feb352d; a ^= a >> 15; a *= 0x846ca68b; return a ^ a >> 16; }
int main(int n, char **arg) {
  static uint8_t ch[W * H], br[W * H]; FILE *f = fopen(arg[1], "wb"); int hd[6] = {0x4E524341, W, H, FR, FPS, LOOP}; fwrite(hd, 4, 6, f);
  const char *R[7] = {".,'`", ":;-~", "=+<>", "/\\|i", "ACRION01", "XZ%&", "#@MW"}; const int RL[7] = {4, 4, 4, 4, 8, 4, 4};
  for (int fr = 0; fr < FR; fr++) {
    float t = fr / (float)FPS, in = ease((t - .2f) / 4.1f), strain = ease((t - 4.1f) / .9f) * (1 - ease((t - 5.3f) / .5f)), apart = ease((t - 5.3f) / 1.7f);
    float gap = (1 - in) * 700 + 62 - 26 * strain + (97 * CW - 62) * apart, bob = 5 * sinf(t * 2.0944f), relax = apart;
    for (int h = 0; h < 2; h++) { pose(h, relax, t); ox[h] = h ? W * CW / 2 + gap / 2 + 1.12f * sc : W * CW / 2 - gap / 2 - 1.1f * sc; oy[h] = H * CH / 2 - 22 + (h ? 12 - bob : -4 + bob) + (1 - in) * (h ? 40 : -50); }
    #pragma omp parallel for schedule(dynamic)
    for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
      float s = 0; int c = 0; for (int k = 0; k < 6; k++) { int hit; float l = shade((x + (k % 2 + .5f) / 2) * CW, (y + (k / 2 + .5f) / 3) * CH, &hit); if (hit) { s += l; c++; } }
      uint8_t C0 = ' ', B = 0; if (c >= 2) { float l = powf(fminf(1, s / c), .8f) * (.55f + .45f * c / 6), g = l; int q = (int)(l * 7); if (q > 6) q = 6; uint32_t r = hsh(x * 7919 + y * 104729 + (hsh(x + y * W) % 9 == 0 ? fr / 4 : 0) * 31); C0 = R[q][r % RL[q]]; B = 74 + (int)(g * 178); }
      ch[y * W + x] = C0; br[y * W + x] = B;
    }
    // ACRION types itself into the space they leave. Brightness 255 means "accent colour".
    int typed = (int)((t - 6.3f) / .2f * 12); int bx = W / 2 - 43, by = H / 2 - 6;
    if (typed > 0) for (int i = 0; i < 6; i++) for (int r = 0; r < 10; r++) for (int k = 0; k < 12; k++) { int col = i * 12 + k; if (col < typed && G[i][r * 7 / 10][k * 2 / 3] == '#') { int fresh = typed - col < 12; uint32_t z = hsh(col * 31 + r * 977 + (fresh ? fr : 0)); int p = (by + r) * W + bx + i * 15 + k; ch[p] = "ACRION"[fresh ? z % 6 : i]; br[p] = 255; } }
    if (t > 7.75f) { const char *o = "[ O P E R A T I N G   S Y S T E M ]"; int L = strlen(o), m = (int)((t - 7.75f) * 60); for (int i = 0; i < L && i < m; i++) if (o[i] != ' ') { int p = (by + 13) * W + W / 2 - L / 2 + i; ch[p] = o[i]; br[p] = 170; } }
    if (typed > 0 && typed < 72) { int X = bx + typed / 12 * 15 + typed % 12; for (int r = 0; r < 10; r++) { ch[(by + r) * W + X] = '|'; br[(by + r) * W + X] = 240; } }
    fwrite(ch, 1, W * H, f); fwrite(br, 1, W * H, f);
  }
  fclose(f); return 0;
}
