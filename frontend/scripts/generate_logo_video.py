import struct, subprocess, tempfile, os, math
from pathlib import Path

FRONTEND_DIR = Path(__file__).resolve().parents[1]
LOGO_IMAGE = FRONTEND_DIR / 'public' / 'assets' / 'icons' / 'logo.jpg'
OUTPUT_VIDEO = FRONTEND_DIR / 'public' / 'assets' / 'icons' / 'animation' / 'logo-intro.mp4'

def make_bitwriter():
    bits = []
    def put_ue(val):
        val += 1
        b = bin(val)[2:]
        bits.append('0' * (len(b) - 1) + b)
    def put_se(val):
        if val <= 0: put_ue(-val * 2)
        else: put_ue(val * 2 - 1)
    def put_u(val, n):
        bits.append(bin(val)[2:].zfill(n))
    def align_zeros():
        cur_len = sum(len(x) for x in bits)
        rem = (8 - (cur_len % 8)) % 8
        if rem > 0: bits.append('0' * rem)
    def to_bytes():
        align_zeros()
        all_bits = ''.join(bits)
        out = bytearray()
        for i in range(0, len(all_bits), 8):
            out.append(int(all_bits[i:i+8], 2))
        return bytes(out)
    return put_ue, put_se, put_u, align_zeros, to_bytes

# Load logo.jpg into memory as raw RGB
with tempfile.NamedTemporaryFile(suffix='.bmp') as tmp_in:
    subprocess.run(['sips', '-s', 'format', 'bmp', str(LOGO_IMAGE), '--out', tmp_in.name], check=True, capture_output=True)
    with open(tmp_in.name, 'rb') as f:
        bmp = f.read()

offset = int.from_bytes(bmp[10:14], 'little')
src_w = int.from_bytes(bmp[18:22], 'little', signed=True)
src_h = abs(int.from_bytes(bmp[22:26], 'little', signed=True))
stride = ((src_w * 3 + 3) // 4) * 4

# Extract grayscale darkness mask (0 = white/ivory background, 255 = full black ink)
src_mask = bytearray(src_w * src_h)
bg_luma = 241.86
for y in range(src_h):
    for x in range(src_w):
        idx = offset + y * stride + x * 3
        b, g, r = bmp[idx], bmp[idx+1], bmp[idx+2]
        luma = 0.299 * r + 0.587 * g + 0.114 * b
        if luma >= bg_luma - 2:
            ink = 0
        else:
            diff = (bg_luma - luma) / bg_luma
            ink = int(min(255, max(0, diff * 1.15 * 255)))
        src_mask[y * src_w + x] = ink

# Video dimension: 640x640
vw, vh = 640, 640
w_mbs, h_mbs = vw // 16, vh // 16 # 40 x 40 = 1600 MBs
fps = 30
total_frames = 90 # 3 seconds

# SPS
put_ue, put_se, put_u, align_zeros, to_bytes = make_bitwriter()
put_u(0, 1); put_u(3, 2); put_u(7, 5) # SPS
put_u(66, 8) # Baseline
put_u(0, 1); put_u(0, 1); put_u(0, 1); put_u(0, 5)
put_u(31, 8) # Level 3.1
put_ue(0); put_ue(0); put_ue(0); put_ue(0); put_ue(1); put_u(0, 1)
put_ue(w_mbs - 1)
put_ue(h_mbs - 1)
put_u(1, 1); put_u(1, 1); put_u(0, 1); put_u(0, 1); put_u(1, 1)
sps = to_bytes()

# PPS
put_ue, put_se, put_u, align_zeros, to_bytes = make_bitwriter()
put_u(0, 1); put_u(3, 2); put_u(8, 5) # PPS
put_ue(0); put_ue(0); put_u(0, 1); put_u(0, 1); put_ue(0); put_ue(0); put_ue(0)
put_u(0, 1); put_u(0, 2); put_se(0); put_se(0); put_se(0); put_u(0, 1); put_u(0, 1); put_u(0, 1)
put_u(1, 1)
pps = to_bytes()

# Precompute scaling mapping from target 640x640 to source 1080x1080
# Center the logo nicely
scale = 1080 / 640

def ease_out(t):
    return 1 - (1 - t) ** 3

def ease_in_out(t):
    return t * t * (3 - 2 * t)

# Render frames
frames = []
bg_y, bg_u, bg_v = 242, 126, 129
fg_y, fg_u, fg_v = 17, 128, 128

for frame_idx in range(total_frames):
    t = frame_idx / (total_frames - 1) # 0.0 to 1.0
    
    # Timeline phases:
    # 1. Background fill: 0 to 12
    # 2. Horizontal through-line: 12 to 32
    # 3. 'estd 2026': 18 to 36
    # 4. 'AURVEE' letters: staggered 26 to 54
    # 5. Underline: 44 to 62
    # 6. Tagline 'MAGAZINE | MEDIA PRODUCTION | BRANDING': 54 to 74
    # 7. Final settle: 74 to 89
    
    line1_progress = max(0.0, min(1.0, (frame_idx - 12) / 20))
    line1_x_max = 14 + (940 - 14) * ease_out(line1_progress)
    
    estd_alpha = max(0.0, min(1.0, (frame_idx - 18) / 18))
    
    # AURVEE letters:
    # x ranges:
    # A: 220..345, U: 345..475, R: 475..630, V: 630..760, E1: 760..895, E2: 895..1035
    letter_ranges = [
        (220, 345, 26),
        (345, 475, 30),
        (475, 630, 34),
        (630, 760, 38),
        (760, 895, 42),
        (895, 1035, 46)
    ]
    letter_alphas = []
    for x1, x2, start_f in letter_ranges:
        p = max(0.0, min(1.0, (frame_idx - start_f) / 14))
        letter_alphas.append((x1, x2, ease_out(p)))
        
    line2_progress = max(0.0, min(1.0, (frame_idx - 44) / 18))
    line2_x_max = 360 + (980 - 360) * ease_out(line2_progress)
    
    tagline_alpha = max(0.0, min(1.0, (frame_idx - 54) / 20))
    
    # Create target frame YUV buffer (vw x vh)
    frame_y = bytearray([bg_y] * (vw * vh))
    frame_u = bytearray([bg_u] * ((vw // 2) * (vh // 2)))
    frame_v = bytearray([bg_v] * ((vw // 2) * (vh // 2)))
    
    if frame_idx >= 12:
        for vy in range(vh):
            sy = int(vy * scale)
            if sy >= src_h: continue
            
            # Fast check if within active logo vertical bands
            if sy < 400 or sy > 720:
                continue
                
            for vx in range(vw):
                sx = int(vx * scale)
                if sx >= src_w: continue
                
                ink = src_mask[sy * src_w + sx]
                if ink == 0: continue
                
                # Element visibility computation:
                pixel_alpha = 0.0
                
                # Check if it's the through-line (y around 515..524, x in 14..940)
                if 516 <= sy <= 523 and 14 <= sx <= 940:
                    if sx <= line1_x_max:
                        pixel_alpha = 1.0
                # Check 'estd 2026' (y 450..485, x 50..185)
                elif 450 <= sy <= 485 and 50 <= sx <= 185:
                    pixel_alpha = estd_alpha
                # Check underline (y 652..660, x 360..980)
                elif 652 <= sy <= 660 and 360 <= sx <= 980:
                    if sx <= line2_x_max:
                        pixel_alpha = 1.0
                # Check tagline (y 680..715, x 340..980)
                elif 680 <= sy <= 715 and 340 <= sx <= 980:
                    pixel_alpha = tagline_alpha
                # Check AURVEE letters (y 400..635)
                elif 400 <= sy <= 635:
                    for lx1, lx2, l_alpha in letter_alphas:
                        if lx1 <= sx <= lx2:
                            pixel_alpha = l_alpha
                            break
                
                if pixel_alpha > 0.0:
                    effective_ink = (ink / 255.0) * pixel_alpha
                    # Blend with background
                    blended_y = int(bg_y * (1.0 - effective_ink) + fg_y * effective_ink)
                    frame_y[vy * vw + vx] = blended_y
                    
                    # Subsample chroma
                    uv_idx = (vy // 2) * (vw // 2) + (vx // 2)
                    blended_u = int(bg_u * (1.0 - effective_ink) + fg_u * effective_ink)
                    blended_v = int(bg_v * (1.0 - effective_ink) + fg_v * effective_ink)
                    frame_u[uv_idx] = blended_u
                    frame_v[uv_idx] = blended_v

    # Encode to H.264 IDR Slice with I_PCM macroblocks
    slice_bytes = bytearray()
    put_ue, put_se, put_u, align_zeros, to_bytes = make_bitwriter()
    put_u(0, 1); put_u(3, 2); put_u(5, 5) # 0x65 IDR
    put_ue(0); put_ue(7); put_ue(0)
    put_u(frame_idx % 16, 4) # frame_num
    put_ue(frame_idx); put_u(0, 4); put_u(0, 1); put_u(0, 1); put_se(0)
    
    # Write I_PCM macroblocks
    for mby in range(h_mbs):
        for mbx in range(w_mbs):
            put_ue(25) # mb_type = I_PCM
            align_zeros()
            slice_bytes.extend(to_bytes())
            put_ue, put_se, put_u, align_zeros, to_bytes = make_bitwriter()
            
            # 256 bytes Y (16x16)
            for row in range(16):
                y_pos = (mby * 16 + row) * vw + (mbx * 16)
                slice_bytes.extend(frame_y[y_pos : y_pos + 16])
                
            # 64 bytes U (8x8)
            for row in range(8):
                u_pos = (mby * 8 + row) * (vw // 2) + (mbx * 8)
                slice_bytes.extend(frame_u[u_pos : u_pos + 8])
                
            # 64 bytes V (8x8)
            for row in range(8):
                v_pos = (mby * 8 + row) * (vw // 2) + (mbx * 8)
                slice_bytes.extend(frame_v[v_pos : v_pos + 8])

    put_u(1, 1) # rbsp_stop_one_bit
    align_zeros()
    slice_bytes.extend(to_bytes())
    frames.append(bytes(slice_bytes))
    if frame_idx % 15 == 0:
        print(f'Rendered frame {frame_idx}/{total_frames}')

print('All frames rendered, packing into MP4 container...')

# Build MP4 container
w, h = vw, vh
duration_per_frame = 1000
timescale = fps * 1000
total_dur = len(frames) * duration_per_frame

samples = []
for i, f in enumerate(frames):
    payload = bytearray()
    if i == 0:
        payload += struct.pack('>I', len(sps)) + sps
        payload += struct.pack('>I', len(pps)) + pps
    payload += struct.pack('>I', len(f)) + f
    samples.append(bytes(payload))
    
mdat_body = b''.join(samples)
mdat = struct.pack('>I', len(mdat_body) + 8) + b'mdat' + mdat_body

ftyp = struct.pack('>I', 32) + b'ftyp' + b'isom' + struct.pack('>I', 0x200) + b'isomiso2avc1mp41'

avcC_data = b'\x01' + sps[1:4] + b'\xff\xe1' + struct.pack('>H', len(sps)) + sps + b'\x01' + struct.pack('>H', len(pps)) + pps
avcC = struct.pack('>I', len(avcC_data) + 8) + b'avcC' + avcC_data

avc1_payload = b'\x00'*6 + struct.pack('>H', 1) + b'\x00'*16 + struct.pack('>HH', w, h) + \
               struct.pack('>II', 0x00480000, 0x00480000) + b'\x00'*4 + struct.pack('>H', 1) + \
               b'\x00'*32 + struct.pack('>H', 0x0018) + struct.pack('>h', -1) + avcC
avc1 = struct.pack('>I', len(avc1_payload) + 8) + b'avc1' + avc1_payload
stsd = struct.pack('>I', len(avc1) + 16) + b'stsd' + b'\x00'*4 + struct.pack('>I', 1) + avc1

stts = struct.pack('>I', 24) + b'stts' + b'\x00'*4 + struct.pack('>I', 1) + struct.pack('>II', len(frames), duration_per_frame)
stsc = struct.pack('>I', 28) + b'stsc' + b'\x00'*4 + struct.pack('>I', 1) + struct.pack('>III', 1, 1, 1)
stsz_payload = b'\x00'*4 + struct.pack('>II', 0, len(frames)) + b''.join(struct.pack('>I', len(s)) for s in samples)
stsz = struct.pack('>I', len(stsz_payload) + 8) + b'stsz' + stsz_payload

chunk_offsets = []
cur = len(ftyp) + 8
for s in samples:
    chunk_offsets.append(cur)
    cur += len(s)
stco_payload = b'\x00'*4 + struct.pack('>I', len(chunk_offsets)) + b''.join(struct.pack('>I', off) for off in chunk_offsets)
stco = struct.pack('>I', len(stco_payload) + 8) + b'stco' + stco_payload

stbl = struct.pack('>I', len(stsd)+len(stts)+len(stsc)+len(stsz)+len(stco)+8) + b'stbl' + stsd + stts + stsc + stsz + stco
vmhd = struct.pack('>I', 20) + b'vmhd' + b'\x00\x00\x00\x01' + b'\x00'*8
dref = struct.pack('>I', 28) + b'dref' + b'\x00'*4 + struct.pack('>I', 1) + struct.pack('>I', 12) + b'url ' + b'\x00\x00\x00\x01'
dinf = struct.pack('>I', len(dref) + 8) + b'dinf' + dref
minf = struct.pack('>I', len(vmhd)+len(dinf)+len(stbl)+8) + b'minf' + vmhd + dinf + stbl
hdlr = struct.pack('>I', 45) + b'hdlr' + b'\x00'*4 + b'\x00'*4 + b'vide' + b'\x00'*12 + b'VideoHandler\x00'
mdhd = struct.pack('>I', 32) + b'mdhd' + b'\x00'*4 + b'\x00'*8 + struct.pack('>II', timescale, total_dur) + b'\x55\xc4\x00\x00'
mdia = struct.pack('>I', len(mdhd)+len(hdlr)+len(minf)+8) + b'mdia' + mdhd + hdlr + minf
tkhd = struct.pack('>I', 92) + b'tkhd' + b'\x00\x00\x00\x0f' + b'\x00'*8 + struct.pack('>I', 1) + b'\x00'*4 + struct.pack('>I', total_dur) + \
       b'\x00'*16 + struct.pack('>9I', 0x00010000, 0, 0, 0, 0x00010000, 0, 0, 0, 0x40000000) + struct.pack('>II', w << 16, h << 16)
trak = struct.pack('>I', len(tkhd)+len(mdia)+8) + b'trak' + tkhd + mdia
mvhd = struct.pack('>I', 108) + b'mvhd' + b'\x00'*4 + b'\x00'*8 + struct.pack('>II', timescale, total_dur) + \
       struct.pack('>I', 0x00010000) + struct.pack('>H', 0x0100) + b'\x00'*10 + \
       struct.pack('>9I', 0x00010000, 0, 0, 0, 0x00010000, 0, 0, 0, 0x40000000) + b'\x00'*24 + struct.pack('>I', 2)
moov = struct.pack('>I', len(mvhd)+len(trak)+8) + b'moov' + mvhd + trak

raw_mp4_path = '/tmp/aurvee_raw_anim.mp4'
with open(raw_mp4_path, 'wb') as f:
    f.write(ftyp + mdat + moov)

print('Raw MP4 generated:', os.path.getsize(raw_mp4_path))

# Run avconvert to produce highly compressed, web-optimized MP4 with faststart
output_mp4 = str(OUTPUT_VIDEO)
res = subprocess.run([
    'avconvert',
    '-s', raw_mp4_path,
    '-p', 'PresetHighestQuality',
    '-o', output_mp4,
    '--replace'
], capture_output=True, text=True)

print('avconvert result:', res.returncode, res.stdout, res.stderr)
if os.path.exists(output_mp4):
    print(f'Successfully created {output_mp4}, size: {os.path.getsize(output_mp4)} bytes')
