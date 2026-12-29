-- Catálogo definitivo: 47 identidades elegidas por la organización
do $$ begin
  if exists (select 1 from tacoland.asignacion_identidad) then raise exception 'CATALOGO_BLOQUEADO'; end if;
end $$;
delete from tacoland.identidades;
insert into tacoland.identidades (id, nombre, categoria) values
(1,'Lady Magnolia','A'),(2,'Madame Violeta','A'),(3,'Condesa Carmesí','A'),(4,'Lady Azahar','A'),(5,'Condesa de las Rosas','A'),
(6,'Queen','A'),(7,'Princess','A'),(8,'Pearl','A'),(9,'Madame Rouge','A'),(10,'Lady Opal','A'),(11,'Lord Sable','A'),(12,'Sir Ivory','A'),(13,'Monsieur Bleu','A'),(14,'Mr. Trance','D'),(15,'Contessa','A'),(16,'Celestine','A'),
(17,'Don Pistacho','B'),(18,'Señor Waffle','B'),(19,'Capitán Queso','B'),(20,'Coco','B'),(21,'Momo','B'),(22,'Moca','B'),(23,'Guada','B'),(24,'Mochi','B'),(25,'Yuzu','B'),
(26,'Señor Espejismo','C'),(27,'Lady Penumbra','C'),(28,'La Dama del Reloj','C'),(29,'Madame Luciérnaga','C'),(30,'El Mago de Marfil','C'),
(31,'Griss','C'),(32,'Oni','C'),(33,'Jinx','C'),(34,'Onyx','C'),(35,'Raven','C'),(36,'Kuro','C'),(37,'Eclipse','C'),(38,'Velvet','C'),(39,'Noir','C'),(40,'Vesper','C'),
(41,'Doctor Cactito','D'),(42,'Vortex','D'),(43,'Apex','D'),(44,'Zenith','D'),(45,'Phantom','D'),(46,'Titan','D'),(47,'Dr. Static','D');
