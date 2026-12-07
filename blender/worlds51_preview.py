"""Render the already exported GLB, keeping export and GPU preview separate."""
import sys,bpy
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent));import worlds51_assets as asset
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(asset.OUT/(asset.THEME+'.glb')))
asset.preview()
