"""Trained Faster R-CNN ResNet50 FPN v2; strict checkpoint loading, no downloads."""
import math


DETECTION_FLOOR = 0.05


def settings(config, options):
    """Validate display/count thresholds before loading any ML dependencies."""
    c = dict(config)
    c.setdefault('det_conf', .35)
    for key in ('det_conf', 'count_conf'):
        value = c.get(key)
        if (isinstance(value, bool) or not isinstance(value, (int, float))
                or not math.isfinite(value) or not DETECTION_FLOOR <= value <= 1):
            raise ValueError(f'{key} must be finite and in [0.05, 1].')
    if 'conf' in options:
        value = options['conf']
        if (isinstance(value, bool) or not isinstance(value, (int, float))
                or not math.isfinite(value) or not DETECTION_FLOOR <= value <= 1):
            raise ValueError('conf must be finite and in [0.05, 1].')
        c['det_conf'] = value
    return c


def format_result(boxes, scores, labels, width, height, c):
    """Keep all native fruit boxes >= .05; display filtering belongs to the GUI."""
    detections = []
    for box, score, label in zip(boxes, scores, labels):
        if label != 1 or not math.isfinite(score) or score < DETECTION_FLOOR:
            continue
        x1, y1, x2, y2 = box
        x1, x2 = max(0, min(width, x1)), max(0, min(width, x2))
        y1, y2 = max(0, min(height, y1)), max(0, min(height, y2))
        detections.append(dict(
            id=f'resnet-{len(detections)}', label='fruit', confidence=score, color='#2563eb',
            x=x1 / width, y=y1 / height, width=(x2 - x1) / width, height=(y2 - y1) / height))
    return dict(detections=detections,
                predicted_count=sum(d['confidence'] >= c['count_conf'] for d in detections),
                detectionThreshold=c['det_conf'], countThreshold=c['count_conf'])


def predict(image_path, weights_path, config, options):
    c = settings(config, options)
    metadata = dict(
        architecture='Faster R-CNN ResNet50-FPN v2', framework='torchvision',
        detectionThreshold=c['det_conf'], countThreshold=c['count_conf'],
        notes=[
            f"Full-image; native torchvision resize {c.get('min_size')}/{c.get('max_size')}; count_conf tuned on val100; no calibration.",
            'Native fixed NMS IoU 0.5, max 500 detections; GUI IoU is ignored.',
            f"Return fruit boxes >= 0.05; display threshold {c['det_conf']}; count threshold {c['count_conf']}.",
        ])
    if options.get('inspect'):
        return metadata
    import torch
    import numpy as np
    from PIL import Image, ImageOps
    from torchvision.models.detection import fasterrcnn_resnet50_fpn_v2
    from torchvision.models.detection.faster_rcnn import FastRCNNPredictor
    model = fasterrcnn_resnet50_fpn_v2(weights=None, weights_backbone=None,
        min_size=config['min_size'], max_size=config['max_size'], box_detections_per_img=500,
        box_score_thresh=.05, box_nms_thresh=.5, rpn_pre_nms_top_n_test=2000,
        rpn_post_nms_top_n_test=1000)
    model.roi_heads.box_predictor = FastRCNNPredictor(model.roi_heads.box_predictor.cls_score.in_features,2)
    checkpoint = torch.load(weights_path, map_location='cpu', weights_only=True)
    model.load_state_dict(checkpoint['model'], strict=True)
    device = torch.device('cuda:0' if torch.cuda.is_available() else 'cpu')
    model.to(device).eval()
    with Image.open(image_path) as source:
        image=ImageOps.exif_transpose(source).convert('RGB')
        width,height=image.size
        x=torch.from_numpy(np.array(image,copy=True)).permute(2,0,1).float().div_(255).to(device)
    with torch.inference_mode(): prediction=model([x])[0]
    result = format_result(
        prediction['boxes'].cpu().tolist(), prediction['scores'].cpu().tolist(),
        prediction['labels'].cpu().tolist(), width, height, c)
    return dict(metadata, **result, device=str(device))
