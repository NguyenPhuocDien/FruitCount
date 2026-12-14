"""Pinned DINOv2/v3 Small backbones with the same Faster R-CNN/FPN detector."""
from collections import OrderedDict
import hashlib
from pathlib import Path
import torch
from torch import nn
from torch.nn import functional as F
import timm
from torchvision.models.detection import FasterRCNN
from torchvision.models.detection.anchor_utils import AnchorGenerator
from torchvision.ops import FeaturePyramidNetwork
from torchvision.ops.feature_pyramid_network import LastLevelMaxPool
SPECS={
 'dinov2_small':('vit_small_patch14_dinov2.lvd142m','timm/vit_small_patch14_dinov2.lvd142m','4610ca143709d58a633b6397a74412c2c3842454'),
 'dinov3_small':('vit_small_patch16_dinov3.lvd1689m','timm/vit_small_patch16_dinov3.lvd1689m','3bf4720a82ec2066db88137180ff1f83a675cef0')}
class DinoBody(nn.Module):
 def __init__(self,encoder):
  super().__init__();self.encoder=encoder
 def forward(self,x):
  fs=self.encoder.forward_intermediates(x,indices=[2,5,8,11],norm=True,intermediates_only=True,output_fmt='NCHW')
  # Both patch sizes produce the same image-relative pyramid strides.
  return [F.interpolate(f,size=(x.shape[-2]//s,x.shape[-1]//s),mode='bilinear',align_corners=False) for f,s in zip(fs,[4,8,16,32])]
class Pyramid(nn.Module):
 def __init__(self,body):
  super().__init__();self.body=body;self.fpn=FeaturePyramidNetwork([384]*4,256,extra_blocks=LastLevelMaxPool());self.out_channels=256
 def forward(self,x):return self.fpn(OrderedDict((str(i),f) for i,f in enumerate(self.body(x))))
def build_model(model_name,pretrained=True,num_classes=2,weights_path=None,**kwargs):
 if model_name not in SPECS:raise ValueError(model_name)
 name,repo,revision=SPECS[model_name]
 enc=timm.create_model(name,pretrained=False,num_classes=0,dynamic_img_size=True,dynamic_img_pad=True)
 if pretrained:
  from huggingface_hub import hf_hub_download
  from safetensors.torch import load_file
  path=weights_path or hf_hub_download(repo,'model.safetensors',revision=revision)
  enc.load_state_dict(load_file(str(path),device='cpu'),strict=True)
  print('PRETRAINED',model_name,revision,hashlib.sha256(Path(path).read_bytes()).hexdigest(),flush=True)
 enc.set_grad_checkpointing(True)
 defaults=dict(rpn_anchor_generator=AnchorGenerator(sizes=((8,),(16,),(32,),(64,),(128,)),aspect_ratios=((.5,1.,2.),)*5),rpn_post_nms_top_n_train=1500,rpn_post_nms_top_n_test=1500,rpn_pre_nms_top_n_train=3000,rpn_pre_nms_top_n_test=3000,box_detections_per_img=1500)
 defaults.update(kwargs)
 return FasterRCNN(Pyramid(DinoBody(enc)),num_classes=num_classes,**defaults)
